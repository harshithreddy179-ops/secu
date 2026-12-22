import { drill } from './drill.js';

// Three levels against one toy app: SSRF, SSTI, deserialization, XXE, then the repair.
// The blind step joins XXE and SSRF. Answers and wrong answers are built by drill().
export default drill([
  {
    level: 'guided', title: 'Point the server inward',
    show: [['The preview feature, which fetches any URL', 'GET /preview?url=<your url>']],
    hints: ['Cloud machines read their own settings from one special address.', 'It is a link-local address in the 169.254 range.', 'The metadata service lives at 169.254.169.254.'],
    ask: { label: 'Which address do you aim the preview at to reach the cloud keys?', placeholder: '0.0.0.0', is: '169.254.169.254',
      accept: [/^https?:\/\/169\.254\.169\.254/, /169\.254\.169\.254/], not: '8.8.8.8',
      say: 'That is the metadata service. On IMDSv1 it hands back the role credentials.',
      near: [[/127\.0\.0\.1|localhost/, 'That reaches the server itself, which is useful, but the credentials live at the metadata address.']] },
  },
  {
    level: 'guided', title: 'Prove the template runs',
    show: [['A greeting that glues your name into the template', 'GET /hello?name=<you>']],
    hints: ['Send a tiny piece of maths the engine would compute.', 'Use the template braces.', 'Send {{7*7}} and read the number.'],
    ask: { label: 'What does the page show if {{7*7}} is evaluated?', placeholder: '', is: '49', accept: [/^49$/], not: '{{7*7}}',
      say: 'A value of 49 means your text was run as template code: server-side template injection.',
      near: [[/\{\{/, 'If the literal braces come back, it is only a value. You are looking for the computed number.']] },
  },
  {
    level: 'hinted', title: 'Choose a safe format',
    hints: ['One of these can rebuild any object, and run code while it does.'],
    show: [['The endpoint rebuilds an object from bytes you send', 'GET /load?s=<base64 bytes>']],
    pick: [
      { id: 'json', text: 'Parse the data as JSON', right: true, say: 'Right. JSON describes only data, so there is nothing for an attacker to execute.' },
      { id: 'pickle', text: 'Keep using pickle, but base64 it', code: 'pickle.loads(b64decode(s))', say: 'Encoding is not protection. pickle still rebuilds objects and runs their __reduce__.' },
      { id: 'pickle2', text: 'Use pickle inside a try/except', code: 'try: pickle.loads(s)', say: 'The command runs during loads, before your except can catch anything.' },
    ],
  },
  {
    level: 'hinted', title: 'Shut the XML parser',
    hints: ['The danger is a feature almost no app needs: document type declarations.'],
    show: [['The XML endpoint parses what you post', 'POST /xml  (body: your XML)']],
    pick: [
      { id: 'dtd', text: 'Disable DTDs and external entities in the parser', code: 'resolve_entities=False, no_network=True, load_dtd=False', right: true, say: 'Right. With no DTD and no external entities, there is nothing to resolve to a file or URL.' },
      { id: 'size', text: 'Reject XML larger than 1 MB', say: 'A size limit slows a billion-laughs bomb a little and does nothing about file reads.' },
      { id: 'strip', text: 'Remove the word ENTITY from the input', say: 'Blocklists on XML are fragile. Turn the parser feature off instead.' },
    ],
  },
  {
    level: 'blind', title: 'Reach the keys through the XML',
    show: [['Only the XML endpoint is exposed now. The preview feature is gone.', 'POST /xml  (body: your XML)']],
    ask: { label: 'In the external entity, what URL pulls the cloud credentials?', placeholder: '', is: 'http://169.254.169.254/latest/meta-data/iam/security-credentials/webapp',
      accept: [/169\.254\.169\.254/], not: 'file:///etc/hostname',
      say: 'XXE became SSRF: the parser fetched the metadata URL and expanded the keys into the document. Two bugs, one request.',
      near: [[/file:/, 'A file read is XXE, but the task is to reach the cloud keys. Those come from a URL, not a file.']] },
  },
  {
    level: 'blind', title: 'Lock the server down', repair: true,
    hints: [],
    tick: { button: 'Apply the fixes', say: 'Every door is shut: no free-form fetches, data-only loading, and a parser that resolves nothing.',
      list: [
        { id: 'allow', text: 'Take an id from a list instead of a URL, and block the server from private ranges', right: true, say: 'This removes the SSRF path at its root.' },
        { id: 'tmpl', text: 'Pass user data as a value into a fixed template', right: true, say: 'This stops the template injection.' },
        { id: 'jsonload', text: 'Load untrusted data as JSON, or verify a signature first', right: true, say: 'This closes the deserialization hole.' },
        { id: 'noxxe', text: 'Disable DTDs and external entities in every XML parser', right: true, say: 'This ends both the file read and the XXE-to-SSRF path.' },
        { id: 'ua', text: 'Change the server banner to hide its version', say: 'Hiding the version changes nothing about any of these bugs.' },
        { id: 'min', text: 'Minify the JavaScript so the endpoints are harder to read', say: 'The endpoints are reachable whether or not the client code is readable.' },
      ] },
  },
]);
