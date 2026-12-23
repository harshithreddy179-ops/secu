import { drill } from './drill.js';

// The capstone: one chain across web, cloud, detection and reporting. The blind
// step is the whole narrative; the repair spans every link.
export default drill([
  {
    level: 'guided', title: 'The way in',
    show: [['A target app has a feature that fetches a URL you supply', 'GET /preview?url=<your url>']],
    hints: ['The server fetches a URL you control.', 'That makes the server your messenger inside its network.', 'It is server-side request forgery.'],
    pick: [
      { id: 'ssrf', text: 'Server-side request forgery (SSRF): the server will fetch addresses only it can reach', right: true, say: 'Right. The web skill opens the door; now pivot with the cloud skill.' },
      { id: 'xss', text: 'Cross-site scripting', say: 'XSS runs in a victim\'s browser; here the server fetches a URL. That is SSRF.' },
      { id: 'sqli', text: 'SQL injection', say: 'No database query here; the server fetching your URL is SSRF.' },
    ],
  },
  {
    level: 'guided', title: 'The pivot',
    show: [['You point the preview at the cloud metadata address', 'GET /preview?url=http://169.254.169.254/latest/meta-data/iam/security-credentials/role']],
    hints: ['Cloud machines read their own credentials from that address.', 'The SSRF makes the server read it for you.', 'You get the role\'s temporary credentials.'],
    pick: [
      { id: 'creds', text: 'The instance role\'s temporary cloud credentials, carrying its permissions', right: true, say: 'Right. Web bug plus cloud metadata equals stolen cloud access: the chain.' },
      { id: 'source', text: 'The application\'s source code', say: 'The metadata service holds credentials, not source. That is what makes it the target.' },
      { id: 'nothing', text: 'Nothing useful', say: 'On IMDSv1 it hands back the role credentials, which is the whole point.' },
    ],
  },
  {
    level: 'hinted', title: 'How the blue team sees it',
    hints: ['Think what is unusual in the logs right after the preview request.'],
    show: [['The defender reviews the logs', 'a web role\'s credentials used, and an outbound call to 169.254.169.254']],
    pick: [
      { id: 'metadata', text: 'An outbound request to the metadata IP right after an inbound request, and the role used from an unusual place', right: true, say: 'Right. That correlation is the detection, and it becomes a Sigma rule.' },
      { id: 'cpu', text: 'High CPU on the web server', say: 'Load tells you little; the tell is the metadata access following a request.' },
      { id: 'none', text: 'There is no way to detect it', say: 'The metadata access and the off-instance credential use are both detectable signals.' },
    ],
  },
  {
    level: 'hinted', title: 'The report that gets paid',
    hints: ['A stranger must be able to reproduce and fix it.'],
    show: [['You are writing it up', 'what does a payable report contain?']],
    pick: [
      { id: 'full', text: 'A clear title, numbered repro steps, concrete impact, evidence, a severity, and a suggested fix', right: true, say: 'Right. You are paid for the report, not the bug; impact and reproducibility decide it.' },
      { id: 'shot', text: 'A single screenshot of the response', say: 'A screenshot alone is not reproducible or actionable; it rarely gets paid.' },
      { id: 'scary', text: 'Strong adjectives about how critical it is', say: 'Inflated severity burns trust. Show demonstrated impact instead.' },
    ],
  },
  {
    level: 'blind', title: 'The whole chain',
    show: [['Summarise the engagement end to end', 'web -> cloud -> detection -> report']],
    hints: [],
    pick: [
      { id: 'summary', text: 'SSRF reached the metadata service and stole the role credentials, which could read storage; it is detectable by the metadata-access log and fixed with an allow-list, IMDSv2 and least privilege', right: true, say: 'Right. That is the full loop: find, chain, prove impact, detect, and repair.' },
      { id: 'onlyweb', text: 'It was only a minor web bug with no real impact', say: 'Chained to the metadata service it became a cloud breach; that is the impact.' },
      { id: 'unfixable', text: 'There is no fix', say: 'There are three, spanning the chain: allow-list, IMDSv2 and least privilege.' },
    ],
  },
  {
    level: 'blind', title: 'Close every link', repair: true,
    hints: [],
    tick: { button: 'Repair the chain', say: 'SSRF closed at the app, the metadata path hardened, the role scoped down, and a detection in place: the same chain now yields nothing, and you would see it if someone tried.',
      list: [
        { id: 'allow', text: 'Fix the SSRF: take an id from a list, not a URL, and block the server from private ranges', right: true, say: 'Removes the way in.' },
        { id: 'imds', text: 'Require IMDSv2 with a hop limit, which an SSRF cannot satisfy', right: true, say: 'Breaks the metadata pivot.' },
        { id: 'least', text: 'Give the workload a least-privilege role', right: true, say: 'Even stolen credentials can do little.' },
        { id: 'detect', text: 'Add detection for metadata access and off-instance credential use', right: true, say: 'So the next attempt is seen.' },
        { id: 'report', text: 'Deliver the finding with reproducible steps, impact and the fixes above', right: true, say: 'The report is the product.' },
        { id: 'ipblock', text: 'Block only the literal metadata IP string in the app', say: 'Alternate forms and DNS tricks bypass a string block; it is a thin extra layer, not the fix.' },
        { id: 'admin', text: 'Leave the role as admin for convenience', say: 'That keeps the blast radius maximal; scope it down.' },
      ] },
  },
]);
