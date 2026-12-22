// Prototype pollution and the fix. Run: node proto_demo.mjs
function merge(t,s){for(const k in s){if(s[k]&&typeof s[k]==='object'){t[k]??={};merge(t[k],s[k]);}else t[k]=s[k];}return t;}
merge({}, JSON.parse('{"__proto__":{"isAdmin":true}}'));
console.log("vulnerable: a new object isAdmin =", ({}).isAdmin);
function safe(t,s){for(const k in s){if(['__proto__','constructor','prototype'].includes(k))continue;if(s[k]&&typeof s[k]==='object'){t[k]??={};safe(t[k],s[k]);}else t[k]=s[k];}return t;}
// reset the pollution for the demo by deleting the planted key
delete Object.prototype.isAdmin;
safe({}, JSON.parse('{"__proto__":{"isAdmin":true}}'));
console.log("safe merge: a new object isAdmin =", ({}).isAdmin);
