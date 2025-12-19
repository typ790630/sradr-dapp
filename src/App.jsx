import { useEffect, useState } from "react";
import { ethers } from "ethers";
import abi from "./abi/SRADR.json";

const CONTRACT_ADDRESS = "0x8b56f6497f90e034320155cec1b62d67adbf688e";

/* ===== 多语言文案 ===== */
const TEXT = {
  zh: {
    title: "SRADR 官方质押",
    connect: "连接钱包",
    wallet: "钱包地址",
    balance: "SRADR 余额",
    myStake: "我的质押",
    noStake: "暂无质押记录",
    stakeAmount: "质押数量",
    reward: "收益",
    unlock: "解锁时间",
    status: "状态",
    claimed: "已领取（历史）",
    unclaimed: "可领取",
    claim: "领取（本金 + 收益）",
    staking: "质押 SRADR",
    confirmStake: "确认质押",
    processing: "处理中...",
    note: "已领取的质押记录仅作历史展示，不代表仍在质押中。",
    risk: "本 DApp 不托管私钥，不具备转走用户资产的能力。",
    faqTitle: "官方说明 / FAQ",
    faq1q: "1️⃣ 为什么没有 Unstake（解押）按钮？",
    faq1a: "本合约采用“到期一次性领取”机制。到期后通过 Claim 一次性领取本金与收益，不存在单独的 Unstake 操作。",
    faq2q: "2️⃣ Claim 后为什么还能看到记录？",
    faq2a: "已领取的质押记录仅作为历史展示，不代表仍在质押中，也不会再次产生收益。",
    faq3q: "3️⃣ 官方是否可以动用我的资产？",
    faq3a: "不可以。所有操作均由用户钱包签名完成，合约与前端均不具备转走用户资产的权限。",
    faq4q: "4️⃣ 前端是否有隐藏后门？",
    faq4a: "前端仅调用 stake / claim 等公开合约方法，不包含任何管理员或特殊地址逻辑。",
    lang: "English",
  },
  en: {
    title: "SRADR Official Staking",
    connect: "Connect Wallet",
    wallet: "Wallet Address",
    balance: "SRADR Balance",
    myStake: "My Stakes",
    noStake: "No staking records",
    stakeAmount: "Staked Amount",
    reward: "Reward",
    unlock: "Unlock Time",
    status: "Status",
    claimed: "Claimed (History)",
    unclaimed: "Claimable",
    claim: "Claim (Principal + Reward)",
    staking: "Stake SRADR",
    confirmStake: "Confirm Stake",
    processing: "Processing...",
    note: "Claimed records are for history display only.",
    risk: "This DApp never holds private keys.",
    faqTitle: "Official Notes / FAQ",
    faq1q: "1️⃣ Why is there no Unstake button?",
    faq1a: "This contract uses a one-time claim model. After maturity, principal and reward are claimed together.",
    faq2q: "2️⃣ Why are claimed records still visible?",
    faq2a: "Claimed records are for historical reference only and no longer generate rewards.",
    faq3q: "3️⃣ Can the team access my funds?",
    faq3a: "No. All actions require wallet signatures. There is no admin withdrawal logic.",
    faq4q: "4️⃣ Is there any hidden backdoor?",
    faq4a: "The frontend only calls public contract methods and contains no privileged logic.",
    lang: "中文",
  },
};

function App() {
  const [lang, setLang] = useState("zh");
  const t = TEXT[lang];

  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState("0");
  const [stakeList, setStakeList] = useState([]);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  async function connectWallet() {
    if (!window.ethereum) return alert("Please install MetaMask");
    const provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    setAccount(accounts[0]);
  }

  async function loadBalance() {
    if (!account) return;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);
    const bal = await contract.balanceOf(account);
    setBalance(ethers.formatUnits(bal, 18));
  }

  async function loadStakes() {
    if (!account) return;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

    let list = [];
    let i = 0;
    while (true) {
      try {
        const s = await contract.stakes(account, i);
        list.push({
          index: i,
          amount: ethers.formatUnits(s.amount, 18),
          reward: ethers.formatUnits(s.reward, 18),
          unlock: Number(s.unlock),
          claimed: s.claimed,
        });
        i++;
      } catch {
        break;
      }
    }
    setStakeList(list);
  }

  async function stake() {
    if (!amount || Number(amount) <= 0) return;
    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, signer);
      const value = ethers.parseUnits(amount, 18);
      const tx = await contract.stake(value, 1);
      await tx.wait();
      setAmount("");
      loadBalance();
      loadStakes();
    } catch {}
    setLoading(false);
  }

  async function claim(index) {
    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, signer);
      const tx = await contract.claim(index);
      await tx.wait();
      loadBalance();
      loadStakes();
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadBalance();
    loadStakes();
  }, [account]);

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h2>{t.title}</h2>
          <button style={styles.langBtn} onClick={() => setLang(lang === "zh" ? "en" : "zh")}>
            {t.lang}
          </button>
        </div>

        {!account ? (
          <button style={styles.primaryBtn} onClick={connectWallet}>
            {t.connect}
          </button>
        ) : (
          <>
            <div style={styles.card}>
              <p>{t.wallet}</p>
              <p style={styles.addr}>{account}</p>
              <p>{t.balance}：<b>{balance}</b></p>
            </div>

            <h3>{t.myStake}</h3>

            {stakeList.length === 0 && <p style={styles.muted}>{t.noStake}</p>}

            {stakeList.map((s) => (
              <div key={s.index} style={styles.card}>
                <p>{t.stakeAmount}：{s.amount}</p>
                <p>{t.reward}：{s.reward}</p>
                <p>{t.unlock}：{new Date(s.unlock * 1000).toLocaleString()}</p>
                <p>{t.status}：{s.claimed ? t.claimed : t.unclaimed}</p>

                {!s.claimed && (
                  <button style={styles.primaryBtn} disabled={loading} onClick={() => claim(s.index)}>
                    {t.claim}
                  </button>
                )}
              </div>
            ))}

            <h3>{t.staking}</h3>

            <input
              style={styles.input}
              placeholder={t.stakeAmount}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <button style={styles.primaryBtn} onClick={stake} disabled={loading}>
              {loading ? t.processing : t.confirmStake}
            </button>

            <p style={styles.note}>{t.note}</p>

            {/* ===== FAQ 区块 ===== */}
            <hr />
            <h3>{t.faqTitle}</h3>

            <p><b>{t.faq1q}</b><br />{t.faq1a}</p>
            <p><b>{t.faq2q}</b><br />{t.faq2a}</p>
            <p><b>{t.faq3q}</b><br />{t.faq3a}</p>
            <p><b>{t.faq4q}</b><br />{t.faq4a}</p>

            <p style={styles.risk}>{t.risk}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* ===== 样式 ===== */
const styles = {
  page: {
    minHeight: "100vh",
    background: "#0b0f1a",
    padding: 20,
    color: "#e5e7eb",
  },
  container: {
    maxWidth: 520,
    margin: "0 auto",
    background: "#0f1424",
    borderRadius: 14,
    padding: 20,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  langBtn: {
    background: "transparent",
    color: "#4da3ff",
    border: "1px solid #4da3ff",
    borderRadius: 6,
    padding: "4px 10px",
  },
  card: {
    background: "#131a33",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  addr: {
    fontSize: 12,
    wordBreak: "break-all",
    color: "#9ca3af",
  },
  muted: { color: "#9ca3af" },
  input: {
    width: "100%",
    padding: 12,
    borderRadius: 10,
    background: "#0b1020",
    border: "1px solid #1f2a4a",
    color: "#fff",
    marginBottom: 10,
  },
  primaryBtn: {
    width: "100%",
    padding: 12,
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    fontWeight: "bold",
  },
  note: { fontSize: 12, color: "#9ca3af" },
  risk: { fontSize: 11, color: "#6b7280", marginTop: 10 },
};

export default App;
