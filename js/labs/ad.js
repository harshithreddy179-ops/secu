import { drill } from './drill.js';

// Active Directory, three levels. The blind step joins Kerberoasting with a
// delegation path: the roasted account is the one that unlocks the chain.
export default drill([
  {
    level: 'guided', title: 'What a service ticket is encrypted with',
    show: [['You ask the KDC for a ticket to a service (an SPN)', 'TGS-REP: an encrypted service ticket']],
    hints: ['Not your password, and not the admin\'s.', 'Think about who runs the service.', 'The service account\'s key.'],
    pick: [
      { id: 'svc', text: 'The service account\'s password-derived key', right: true, say: 'Right. That is why any user can request one and crack it offline: Kerberoasting.' },
      { id: 'me', text: 'Your own password', say: 'No. If it used your key, cracking it would reveal nothing useful. It uses the service account\'s key.' },
      { id: 'da', text: 'The Domain Admin password', say: 'No. It is the service account that runs the SPN, not an admin.' },
    ],
  },
  {
    level: 'guided', title: 'Which encryption makes roasting fast',
    hints: ['One older cipher cracks in seconds.', 'AES is far slower to crack.', 'It is RC4-HMAC (etype 0x17).'],
    ask: { label: 'Which Kerberos encryption type (name it) makes a roasted ticket crack quickly?', placeholder: '', is: 'rc4',
      accept: [/rc4/i, /0x17/, /\b23\b/, /arcfour/i], not: 'aes', say: 'Right. RC4-HMAC (etype 0x17 / 23) cracks fast; forcing AES and disabling RC4 is a real defence.',
      near: [[/aes/i, 'AES tickets are the slow, safer kind. Which older cipher do attackers try to downgrade to?']] },
  },
  {
    level: 'hinted', title: 'The dangerous delegation',
    hints: ['One kind lets a server impersonate anyone who connects to it.'],
    show: [['A server is set with', 'unconstrained delegation']],
    pick: [
      { id: 'unc', text: 'It can impersonate any user who connects, so a visiting Domain Admin\'s ticket can be captured', right: true, say: 'Right. Unconstrained delegation turns one server into a domain-wide risk.' },
      { id: 'safe', text: 'It is the safest delegation setting', say: 'It is the most dangerous: it allows impersonating anyone, not a limited service.' },
      { id: 'none', text: 'It disables Kerberos', say: 'It does not disable Kerberos; it widens what the server may do with others\' tickets.' },
    ],
  },
  {
    level: 'hinted', title: 'The finish: pulling every hash',
    hints: ['One technique asks a DC to replicate password data.'],
    show: [['You have gained a Domain Admin-equivalent right', 'the right to replicate the directory']],
    pick: [
      { id: 'dcsync', text: 'DCSync: ask a Domain Controller to replicate password hashes, including krbtgt', right: true, say: 'Right. With the krbtgt hash you can forge golden tickets.' },
      { id: 'reset', text: 'Reset every user\'s password one by one', say: 'Loud and unnecessary. Replication hands you the hashes directly.' },
      { id: 'reboot', text: 'Reboot the Domain Controller', say: 'That achieves nothing. The goal is to read the hashes via replication.' },
    ],
  },
  {
    level: 'blind', title: 'Chain the roast into the path',
    show: [['BloodHound shows:', 'svc_sql (roastable) -> is local admin on WEB01 -> a Domain Admin logs into WEB01 nightly']],
    hints: [],
    pick: [
      { id: 'chain', text: 'Crack svc_sql, use its admin rights on WEB01, and capture the Domain Admin\'s credential there', right: true, say: 'Right. Kerberoasting gives the first account; the graph turns it into Domain Admin. Two techniques, one path.' },
      { id: 'dc', text: 'Attack the Domain Controller directly over the network', say: 'The DC is hardened and patched. The path runs through the roastable account and the shared workstation, not a frontal attack.' },
      { id: 'phish', text: 'Phish the Domain Admin', say: 'Out of scope and unnecessary: the roast plus the existing path already reach Domain Admin.' },
    ],
  },
  {
    level: 'blind', title: 'Cut every step', repair: true, hints: [],
    tick: { button: 'Harden the domain', say: 'gMSA, no unconstrained delegation, tiering and krbtgt rotation remove the path at every step.',
      list: [
        { id: 'gmsa', text: 'Move service accounts to gMSA or 25+ char random passwords, AES only', right: true, say: 'Roasting svc_sql no longer works.' },
        { id: 'deleg', text: 'Remove unconstrained delegation', right: true, say: 'No server can impersonate arbitrary users.' },
        { id: 'tier', text: 'Tier admins so Domain Admins never log into workstations', right: true, say: 'Their credentials never land on WEB01.' },
        { id: 'krbtgt', text: 'Rotate krbtgt and monitor replication (DCSync)', right: true, say: 'Golden tickets are cut off and DCSync is detected.' },
        { id: 'rename', text: 'Rename the Administrator account', say: 'Renaming hides nothing from an attacker who reads the directory.' },
        { id: 'av', text: 'Install more antivirus on the DC', say: 'These are configuration paths, not malware; antivirus does not cut them.' },
      ] },
  },
]);
