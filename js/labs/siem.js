import { drill } from './drill.js';

// Blue team, three levels. The blind step joins detection with response:
// correlate two logs, then contain before eradicating. The "repair" is the posture.
export default drill([
  {
    level: 'guided', title: 'Who is knocking?',
    show: [['An excerpt of the SSH log, counted', '$ grep "Failed password" auth.log | awk \'{print $(NF-5)}\' | sort | uniq -c | sort -rn\n     28 admin   (from 203.0.113.9)\n      1 mira    (from 198.51.100.4)']],
    hints: ['One address failed to log in far more than anyone else.', 'A single failure then a success is a typo; 28 is not.', 'The noisy address is 203.0.113.9.'],
    ask: { label: 'Which IP address is brute forcing SSH?', placeholder: '', is: '203.0.113.9',
      accept: [/203\.0\.113\.9/], not: '198.51.100.4', say: 'Right. 28 failures from one address is a brute force, not a mistake.',
      near: [[/198\.51\.100\.4/, 'That address failed once then logged in: a typo, not an attack. Look for the one with dozens of failures.']] },
  },
  {
    level: 'guided', title: 'Did it work?',
    show: [['The success line', '$ grep "Accepted password" auth.log | grep 203.0.113.9\nMar 14 00:26:24 web1 sshd[2200]: Accepted password for admin from 203.0.113.9 port 41099 ssh2']],
    hints: ['Look at the address on the Accepted line.', 'It is the same address that just failed 28 times.', 'Failures then a success from one IP means the brute force succeeded.'],
    pick: [
      { id: 'yes', text: 'Yes: the same address that failed 28 times then got an Accepted', right: true, say: 'Right. Failures followed by a success from one source is a brute force that worked. This is now an incident.' },
      { id: 'no', text: 'No: a success means everything is fine', say: 'The success is the problem: it is the attacker getting in after 28 tries.' },
      { id: 'maybe', text: 'Cannot tell from logs', say: 'You can: the Accepted line is from 203.0.113.9, the same address as the failures.' },
    ],
  },
  {
    level: 'hinted', title: 'Write the detection',
    hints: ['A good rule must not fire on mira\'s single typo.'],
    show: [['Two candidate Sigma conditions', 'A) message|contains: "Failed password"            (fires on every failure)\nB) count() by src_ip > 10 within 5m  AND a later success']],
    pick: [
      { id: 'threshold', text: 'B: more than ten failures from one IP in five minutes, then a success', right: true, say: 'Right. The threshold and the correlation catch the attack and ignore the typo.' },
      { id: 'every', text: 'A: alert on every failed password', say: 'That fires constantly, including on mira. Alert fatigue means the real one gets ignored.' },
      { id: 'success', text: 'Alert on every successful login', say: 'Successful logins are normal all day. You would drown in alerts.' },
    ],
  },
  {
    level: 'hinted', title: 'Name the technique',
    hints: ['Map the behaviour to MITRE ATT&CK so you can check your coverage.'],
    show: [['The behaviour', 'Many password guesses against one account until one works']],
    pick: [
      { id: 'brute', text: 'Credential Access -> Brute Force (T1110)', right: true, say: 'Right. Mapping to ATT&CK lets you ask which paired techniques you also need to detect.' },
      { id: 'phish', text: 'Initial Access -> Phishing (T1566)', say: 'No email or lure here; this is guessing passwords directly.' },
      { id: 'exfil', text: 'Exfiltration over C2 (T1041)', say: 'That comes later, if they steal data. The login stage is brute force.' },
    ],
  },
  {
    level: 'blind', title: 'Contain the right way',
    show: [['A second log, same host, minutes later', 'web1 -> 203.0.113.9:443  outbound, every 60s  (a beacon)\nThe attacker is on web1 and it is now calling home.']],
    hints: [],
    pick: [
      { id: 'isolate', text: 'Isolate web1 from the network but leave it powered on, then scope the other hosts', right: true, say: 'Right. Containment stops the spread and the beacon while preserving memory evidence; scope before you eradicate.' },
      { id: 'reboot', text: 'Reboot web1 immediately to clear the malware', say: 'Reboot destroys the memory evidence and the root-cause story, and the attacker returns through the same hole.' },
      { id: 'ignore', text: 'Block the one IP at the firewall and close the ticket', say: 'The attacker changes IP in minutes, and you have not scoped the other hosts or rotated the stolen credential.' },
    ],
  },
  {
    level: 'blind', title: 'The posture that would have caught it', repair: true,
    hints: [],
    tick: { button: 'Set the posture', say: 'Central logging, correlation alerts, contain-before-eradicate and credential rotation: the brute force is caught early and the response is clean.',
      list: [
        { id: 'central', text: 'Ship every host\'s logs to a central SIEM in real time', right: true, say: 'So an attacker who wipes web1 cannot erase the evidence.' },
        { id: 'correlate', text: 'Alert on many failures then a success from one IP, not on single events', right: true, say: 'Catches the attack without drowning in alerts.' },
        { id: 'contain', text: 'Contain (isolate, keep running) before eradicating, and scope all hosts', right: true, say: 'Preserves evidence and finds every foothold.' },
        { id: 'rotate', text: 'Rotate the credentials that were exposed', right: true, say: 'A valid stolen password lets the attacker straight back in.' },
        { id: 'delete', text: 'Delete the logs to remove the attacker\'s traces', say: 'That destroys your own evidence. Never do this.' },
        { id: 'hashblock', text: 'Block only the attacker\'s current IP and nothing else', say: 'A single IP block is trivially bypassed and does not address the foothold.' },
      ] },
  },
]);
