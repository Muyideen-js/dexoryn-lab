// Browser wallet discovery (EIP-6963) with a window.ethereum fallback.
// Works with OKX Wallet, MetaMask, TokenPocket, Bitget Wallet, imToken, Rabby, …

export function discoverWallets(timeout = 350) {
  return new Promise((resolve) => {
    const found = new Map();
    const onAnnounce = (e) => {
      const { info, provider } = e.detail || {};
      if (info && info.uuid && provider) found.set(info.uuid, { id: info.uuid, name: info.name, icon: info.icon, provider });
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      const list = [...found.values()];
      if (!list.length && window.ethereum) list.push({ id: "injected", name: "Browser wallet", icon: null, provider: window.ethereum });
      resolve(list);
    }, timeout);
  });
}

const POLYGON = { chainId: "0x89", chainName: "Polygon", nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 }, rpcUrls: ["https://polygon-rpc.com"], blockExplorerUrls: ["https://polygonscan.com"] };

/** Ask the wallet for an account and (best effort) switch it to Polygon. Returns the address. */
export async function connectWallet(provider) {
  const accounts = await provider.request({ method: "eth_requestAccounts" });
  const address = accounts && accounts[0];
  if (!address) throw new Error("no_account");
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: POLYGON.chainId }] });
  } catch (e) {
    if (e && e.code === 4902) {
      try { await provider.request({ method: "wallet_addEthereumChain", params: [POLYGON] }); } catch {}
    }
  }
  return address;
}

export const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const isAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test(String(a || "").trim());
