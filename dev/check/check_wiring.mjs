// 起動の組み立て(main.js)の検算: 週次の引き落としの順番が、旧い market-engine.js の呼び順のまま渡されていること。
//   market-engine.js は bank / loan / mail-order / insurance を import できない(循環になる)ので、main.js が関数を渡している。
//   渡し忘れると、利息・ローン返済・保険料が黙って動かなくなるので、ここで固定する。
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] ?? "scripts");
const src = fs.readFileSync(path.join(root, "main.js"), "utf8");
const m = src.match(/setWeeklyBillings\(\[([^\]]*)\]\)/);
let errors = 0;
const want = ["applyBankInterest", "applyLoanBilling", "applyCardBilling", "applyMailOrderPrimeBilling", "applyInsuranceBilling"];
const got = m ? m[1].split(",").map((x) => x.trim()).filter(Boolean) : [];
if (JSON.stringify(got) !== JSON.stringify(want)) { console.log(`NG  週次の引き落としの順番: ${got.join(", ") || "(未設定)"}`); errors++; }
const eng = fs.readFileSync(path.join(root, "economy/market-engine.js"), "utf8");
if (!/for \(const billing of weeklyBillings\) billing\(\);/.test(eng)) { console.log("NG  market-engine.js が weeklyBillings を呼んでいない"); errors++; }
console.log(errors === 0 ? "OK  週次の引き落としの組み立て" : `${errors} 件の問題`);
process.exit(errors ? 1 : 0);
