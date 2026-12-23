import { drill } from './drill.js';

// Secure architecture, three levels. The blind step joins zero trust with least
// privilege to limit the blast radius of a single foothold.
export default drill([
  {
    level: 'guided', title: 'Find the boundary',
    show: [['A simple design', '[ browser ] --request--> [ API ] --> [ database ]']],
    hints: ['A trust boundary is where data crosses from untrusted to trusted.', 'The browser is outside your control; the API is inside.', 'The line between them is the boundary.'],
    pick: [
      { id: 'browserapi', text: 'Between the browser and the API: validate and authenticate every request there', right: true, say: 'Right. The boundary is where untrusted input becomes trusted, so that is where the checks go.' },
      { id: 'none', text: 'There is no trust boundary in this design', say: 'The browser is untrusted and the API is trusted; the line between them is a boundary.' },
      { id: 'apidb', text: 'Only between the API and the database', say: 'That matters too, but the first untrusted input arrives at the API from the browser.' },
    ],
  },
  {
    level: 'guided', title: 'Name the threat',
    show: [['A user edits the request before sending', 'POST /cart  price=220   ->   price=1']],
    hints: ['Think STRIDE: which letter is changing data they should not?', 'They are altering data in transit.', 'That is Tampering.'],
    pick: [
      { id: 'tamper', text: 'Tampering: changing data (the price) that the server should not trust from the client', right: true, say: 'Right. The counter is server-side integrity: never trust a client-supplied price.' },
      { id: 'dos', text: 'Denial of service', say: 'Nothing is being made unavailable; data is being altered. That is Tampering.' },
      { id: 'repud', text: 'Repudiation', say: 'Repudiation is denying an action; here they are tampering with a value.' },
    ],
  },
  {
    level: 'hinted', title: 'Zero-trust the internal call',
    hints: ['Being "on the internal network" is not an identity.'],
    show: [['An internal metrics API', 'trusts any request from inside the network, no authentication']],
    pick: [
      { id: 'authn', text: 'Authenticate and authorise every request by identity (e.g. mutual TLS), regardless of network location', right: true, say: 'Right. Zero trust: location is not identity, so a foothold inside grants nothing.' },
      { id: 'vpn', text: 'Put it behind the VPN and trust everything inside', say: 'That is the perimeter model that keeps failing: one foothold inside then trusts everything.' },
      { id: 'hide', text: 'Give it an obscure URL so attackers cannot find it', say: 'Security by obscurity alone fails; an internal attacker finds it. Authenticate the request.' },
    ],
  },
  {
    level: 'hinted', title: 'Least privilege',
    hints: ['What does the web app actually need to do to the database?'],
    show: [['The web app connects to the database as', 'an admin account (full read/write/drop on everything)']],
    pick: [
      { id: 'scope', text: 'Give it an account scoped to the exact tables and operations it needs, nothing more', right: true, say: 'Right. Least privilege shrinks the blast radius of any injection or bug.' },
      { id: 'keep', text: 'Keep admin: it is simpler and it works', say: 'It also means one SQL injection can drop every table. Scope the account down.' },
      { id: 'password', text: 'Just use a longer database password', say: 'A strong password does not help once the app itself is the one querying. Reduce its rights.' },
    ],
  },
  {
    level: 'blind', title: 'Limit the blast radius',
    show: [['A flat internal network', 'web app compromised -> it can reach the database, the admin panel, every other service directly']],
    hints: [],
    pick: [
      { id: 'segment', text: 'Microsegment with default-deny between zones, authenticate every hop, and give each service least privilege', right: true, say: 'Right. Zero trust plus least privilege plus segmentation means one foothold is no longer a skeleton key.' },
      { id: 'av', text: 'Install antivirus on the web server', say: 'That does nothing about a flat network where one foothold reaches everything.' },
      { id: 'bigfw', text: 'Add a bigger firewall at the perimeter', say: 'The attacker is already inside the perimeter; the problem is the trusting flat inside.' },
    ],
  },
  {
    level: 'blind', title: 'Design it safe', repair: true,
    hints: [],
    tick: { button: 'Apply the principles', say: 'Least privilege, fail closed, secure defaults, defence in depth, per-request authentication and minimal surface: the design survives the attacks, instead of relying on nobody finding the hole.',
      list: [
        { id: 'least', text: 'Least privilege for every account, service and token', right: true, say: 'Shrinks the blast radius of every bug.' },
        { id: 'failclosed', text: 'Fail closed: on error or doubt, deny', right: true, say: 'A broken check must refuse, not wave everyone through.' },
        { id: 'defaults', text: 'Ship secure defaults, so safety is not opt-in', right: true, say: 'Most people never change the default.' },
        { id: 'depth', text: 'Layer independent controls (defence in depth)', right: true, say: 'No single failure is fatal.' },
        { id: 'authn', text: 'Authenticate and authorise every request by identity', right: true, say: 'Network location grants nothing.' },
        { id: 'surface', text: 'Remove features, ports and endpoints you do not need', right: true, say: 'The smallest system is the easiest to secure.' },
        { id: 'trustnet', text: 'Trust anything already inside the network', say: 'A flat, trusting inside is how one foothold becomes a full breach.' },
        { id: 'failopen', text: 'Fail open so a broken check never blocks a user', say: 'That hands dangerous actions to everyone the moment the check wobbles.' },
      ] },
  },
]);
