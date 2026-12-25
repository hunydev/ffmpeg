const dns = require("node:dns");
const net = require("node:net");

if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(false);
}
if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

const resolver = new dns.Resolver();
resolver.setServers(["1.1.1.1", "8.8.8.8"]);

const cache = new Map();

function resolveExternalIPv4(hostname, cb) {
  if (!hostname || hostname === "localhost" || net.isIP(hostname)) {
    return cb(null, [hostname === "localhost" ? "127.0.0.1" : hostname]);
  }
  const hit = cache.get(hostname);
  if (hit && hit.exp > Date.now()) {
    return cb(null, hit.addrs);
  }
  resolver.resolve4(hostname, (err, addrs) => {
    if (!err && addrs && addrs.length > 0) {
      cache.set(hostname, { addrs, exp: Date.now() + 60_000 });
      return cb(null, addrs);
    }
    return cb(err || new Error(`ENOTFOUND ${hostname}`));
  });
}

const origLookup = dns.lookup.bind(dns);
dns.lookup = function patchedLookup(hostname, options, callback) {
  let opts = options;
  let cb = callback;
  if (typeof options === "function") {
    cb = options;
    opts = {};
  } else if (typeof options === "number") {
    opts = { family: 4 };
  }
  const wantAll = Boolean(opts && opts.all);

  resolveExternalIPv4(hostname, (err, addrs) => {
    if (!err && addrs && addrs.length > 0) {
      if (wantAll) {
        return cb(null, addrs.map((address) => ({ address, family: 4 })));
      }
      return cb(null, addrs[0], 4);
    }
    return origLookup(hostname, { ...(opts || {}), family: 4 }, cb);
  });
};

const origPromisesLookup = dns.promises.lookup.bind(dns.promises);
dns.promises.lookup = function patchedPromisesLookup(hostname, options) {
  const opts = typeof options === "number" ? { family: 4 } : (options || {});
  const wantAll = Boolean(opts.all);
  return new Promise((resolve, reject) => {
    resolveExternalIPv4(hostname, (err, addrs) => {
      if (!err && addrs && addrs.length > 0) {
        if (wantAll) {
          return resolve(addrs.map((address) => ({ address, family: 4 })));
        }
        return resolve({ address: addrs[0], family: 4 });
      }
      origPromisesLookup(hostname, { ...opts, family: 4 }).then(resolve, reject);
    });
  });
};
