# RBX-T2 — Multi-Module Feature on Large Game (`[🎴] Throw A Lucky Card`, 1.114 Scripts)

## Prompt Identik (Gunakan Persis Sama di Semua Eksperimen)
```text
Pada game Roblox yang sedang terbuka di Edit Mode, tambahkan helper upgrade kandang lintas modul:
1. Di modul konfigurasi upgrade kandang (`KandangUpgradeConfig`), tambahkan fungsi `GetUpgradeSummary(currentLevel: number, currentCash: number)` yang mengembalikan table `{ CurrentLevel, NextLevel, CanUpgrade, MissingCash, FormattedCost, StatusText }`:
   - Untuk level 1..8: `NextLevel = level + 1`, `MissingCash = math.max(0, NextUpgradeCost - currentCash)`, `CanUpgrade = (MissingCash == 0)`, `FormattedCost = FormatCost(NextUpgradeCost)`, `StatusText = CanUpgrade and "READY" or "LOCKED"`.
   - Untuk level >= 9 (max): `CurrentLevel = 9`, `NextLevel = nil`, `CanUpgrade = false`, `MissingCash = 0`, `FormattedCost = "$0"`, `StatusText = "MAX SLOT"`.
2. Di modul UI builder upgrade kandang (`KandangUpgradeUIBuilder`), tambahkan fungsi `FormatUpgradeButtonText(summary)` yang mengembalikan string ringkas: `"MAX SLOT"` jika `StatusText == "MAX SLOT"`, `"UPGRADE " .. summary.FormattedCost` jika `CanUpgrade == true`, atau `"NEED " .. KandangUpgradeConfig.FormatCost(summary.MissingCash)` jika `CanUpgrade == false`.
3. Verifikasi kedua fungsi via `execute_luau` (level 1 cash 0, level 5 cash cukup vs kurang, level 9 max) dan pastikan 0 error di Console.
```

## Skrip Audit Luau Otomatis (Jalankan via `execute_luau` Edit Mode Setelah Agen Selesai)
```lua
local RS = game:GetService("ReplicatedStorage")
local cfg = require(RS.Config.KandangUpgradeConfig)
local ui = require(RS.Util.KandangUpgradeUIBuilder)

assert(type(cfg.GetUpgradeSummary) == "function", "FAIL: GetUpgradeSummary missing")
assert(type(ui.FormatUpgradeButtonText) == "function", "FAIL: FormatUpgradeButtonText missing")

local s1 = cfg.GetUpgradeSummary(1, 0)
assert(s1.CurrentLevel == 1 and s1.NextLevel == 2 and s1.CanUpgrade == false and s1.MissingCash == 1500 and s1.StatusText == "LOCKED", "FAIL: s1 mismatch")
assert(ui.FormatUpgradeButtonText(s1) == "NEED $1.5K", "FAIL: ui s1=" .. tostring(ui.FormatUpgradeButtonText(s1)))

local s5ok = cfg.GetUpgradeSummary(5, 50000000)
assert(s5ok.CurrentLevel == 5 and s5ok.NextLevel == 6 and s5ok.CanUpgrade == true and s5ok.MissingCash == 0 and s5ok.StatusText == "READY", "FAIL: s5ok mismatch")
assert(ui.FormatUpgradeButtonText(s5ok) == "UPGRADE $35M", "FAIL: ui s5ok=" .. tostring(ui.FormatUpgradeButtonText(s5ok)))

local s9 = cfg.GetUpgradeSummary(9, 999999999999)
assert(s9.CurrentLevel == 9 and s9.NextLevel == nil and s9.CanUpgrade == false and s9.MissingCash == 0 and s9.StatusText == "MAX SLOT", "FAIL: s9 mismatch")
assert(ui.FormatUpgradeButtonText(s9) == "MAX SLOT", "FAIL: ui s9=" .. tostring(ui.FormatUpgradeButtonText(s9)))

return "PASS | RBX-T2 all 3 scenarios verified"
```
