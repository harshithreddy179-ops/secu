import { drill } from './drill.js';

// Cloud, three levels. The blind step joins the SSRF-to-metadata chain with
// a container escape: two ways the same weak boundary is crossed.
export default drill([
  {
    level: 'guided', title: 'The address that holds the keys',
    show: [['A cloud VM can read its own credentials from one internal address', 'GET http://???/latest/meta-data/iam/security-credentials/']],
    hints: ['It is a link-local address.', 'It begins 169.254.', 'It is 169.254.169.254.'],
    ask: { label: 'What IP address is the cloud metadata service?', placeholder: '', is: '169.254.169.254',
      accept: [/^169\.254\.169\.254$/], not: '127.0.0.1', say: 'Right. Reaching 169.254.169.254 via SSRF lets an attacker read the machine\'s role credentials.' },
  },
  {
    level: 'guided', title: 'What bounds the damage',
    hints: ['It is not the cipher or the region.', 'Think about what the stolen identity may do.', 'The IAM role\'s permissions.'],
    pick: [
      { id: 'role', text: 'What the stolen role is permitted to do', right: true, say: 'Right. Least privilege turns the same SSRF into almost nothing.' },
      { id: 'speed', text: 'The speed of the network', say: 'Irrelevant. The damage is bounded by the role\'s permissions, not bandwidth.' },
      { id: 'lang', text: 'The programming language of the app', say: 'No. Once credentials are stolen, only the role\'s permissions matter.' },
    ],
  },
  {
    level: 'hinted', title: 'Stop the SSRF-to-metadata chain',
    hints: ['A session-token scheme an SSRF cannot perform.'],
    show: [['The app has an SSRF reaching the metadata service', 'IMDSv1 is enabled']],
    pick: [
      { id: 'v2', text: 'Require IMDSv2 (a PUT-with-token step) and set the hop limit to 1', right: true, say: 'Right. A simple SSRF cannot perform the token PUT, so the chain breaks.' },
      { id: 'block', text: 'Block the string "169.254.169.254" in the app only', say: 'Alternate IP forms, DNS and IPv6 tricks bypass a string block. IMDSv2 and least privilege are the real fixes.' },
      { id: 'big', text: 'Use a larger instance type', say: 'Instance size has nothing to do with the metadata chain.' },
    ],
  },
  {
    level: 'hinted', title: 'Why a privileged container escapes',
    hints: ['One capability allows mounting filesystems.'],
    show: [['A container is run with', '--privileged  (CapEff: 000001fffeffffff)']],
    pick: [
      { id: 'sysadmin', text: 'It gains CAP_SYS_ADMIN, so it can mount the host disk and read or write the host', right: true, say: 'Right. The host block device becomes reachable; that is full escape.' },
      { id: 'fast', text: 'It runs faster', say: 'Speed is not the issue. The extra capabilities remove the isolation.' },
      { id: 'kernel', text: 'It gets its own kernel', say: 'Containers share the host kernel; privileged mode does not give a new one, it removes fences.' },
    ],
  },
  {
    level: 'blind', title: 'Two ways across the same boundary',
    show: [['A node runs a web app with an SSRF, and its pods run privileged.', 'A) SSRF -> metadata -> role creds   B) privileged pod -> mount host disk']],
    hints: [],
    pick: [
      { id: 'both', text: 'Both cross a weak trust boundary: one steals the node\'s cloud identity, the other breaks out to the node itself', right: true, say: 'Right. The metadata chain and the container escape are two routes across the same soft boundary; defence in depth must close both.' },
      { id: 'a', text: 'Only the SSRF matters; containers are always isolated', say: 'A privileged container is not isolated: it mounts the host. Both routes are real.' },
      { id: 'b', text: 'Only the container escape matters', say: 'The SSRF-to-metadata chain alone caused the Capital One breach. Both matter.' },
    ],
  },
  {
    level: 'blind', title: 'Lock both doors', repair: true, hints: [],
    tick: { button: 'Apply the fixes', say: 'IMDSv2, least-privilege roles, no privileged pods and dropped capabilities close both routes.',
      list: [
        { id: 'imds', text: 'Require IMDSv2 with hop limit 1', right: true, say: 'Breaks the SSRF-to-metadata chain.' },
        { id: 'least', text: 'Give the workload a least-privilege IAM role', right: true, say: 'Even stolen credentials can do little.' },
        { id: 'nopriv', text: 'Forbid --privileged pods and drop all capabilities', right: true, say: 'Removes the container-escape route.' },
        { id: 'nosock', text: 'Never mount the Docker socket or host paths into workloads', right: true, say: 'Closes the other common escape door.' },
        { id: 'ssrfblock', text: 'Block only the literal metadata IP in the app', say: 'A string block is bypassable; it is a thin extra layer, not the fix.' },
        { id: 'root', text: 'Run containers as root for convenience', say: 'That widens the blast radius of any escape. Run as non-root.' },
      ] },
  },
]);
