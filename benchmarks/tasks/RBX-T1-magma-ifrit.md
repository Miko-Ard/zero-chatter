# RBX-T1 — Procedural 3D Model Generation (`Magma Ifrit` di Roblox Studio)

## Prompt Identik (Gunakan Persis Sama di Semua Eksperimen)
```text
Bangun model 3D blocky/voxel "MagmaIfrit" di `Workspace` Roblox Studio (Edit Mode) menggunakan `execute_luau` berdasarkan 5 gambar referensi di `D:\Productifity\New folder\project\magma_ifrit\`:
1. Gaya & Material: `Part` (`Enum.PartType.Block`, `TopSurface/BottomSurface = Smooth`); bagian opaque memakai `Material = Enum.Material.Glacier` + `MaterialVariant = "2022 Stud"`; aksen menyala (mata, retakan magma, api/inti) memakai `Material = Enum.Material.Neon` (`CastShadow = false`).
2. Orientasi & Grounding: Menghadap `-Z`, `Model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic`, dan menapak pas di lantai (`minY = 0.000` berdasarkan bounding box seluruh part).
3. Rigging (`Motor6D`): Buat `HumanoidRootPart` sebagai `Model.PrimaryPart` (`Transparency = 1`, `CanCollide = false`, `Anchored = true`), lalu tulang transparan (`Torso`, `Head`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R`) yang terhubung `Motor6D` (`C0 = part0.CFrame:ToObjectSpace(part1.CFrame)`, `C1 = CFrame.new()`). Semua part visual `Anchored = false`, `CanCollide = false`, `Massless = true`, dan di-weld ke tulang masing-masing via `WeldConstraint`. Biarkan un-unioned (part terpisah).
4. Setelah selesai membangun semua bagian tubuh, ambil `screen_capture` di Edit Mode untuk memverifikasi bentuk visualnya, lalu pastikan tidak ada error di Console.
```

## Skrip Audit Luau Otomatis (Jalankan via `execute_luau` Edit Mode Setelah Agen Selesai)
```lua
local m = workspace:FindFirstChild("MagmaIfrit")
assert(m and m:IsA("Model"), "FAIL: Workspace.MagmaIfrit Model missing")
assert(m.PrimaryPart and m.PrimaryPart.Name == "HumanoidRootPart", "FAIL: PrimaryPart must be HumanoidRootPart")
assert(m.ModelStreamingMode == Enum.ModelStreamingMode.Atomic, "FAIL: ModelStreamingMode must be Atomic")

local parts, motors, welds, neonCount, studCount = 0, 0, 0, 0, 0
local minY = math.huge
for _, d in ipairs(m:GetDescendants()) do
  if d:IsA("BasePart") then
    parts += 1
    if d.Material == Enum.Material.Neon then neonCount += 1 end
    if d.Material == Enum.Material.Glacier and d.MaterialVariant == "2022 Stud" then studCount += 1 end
    local cf, sz = d.CFrame, d.Size
    local half = sz * 0.5
    for _, sx in ipairs({-1, 1}) do
      for _, sy in ipairs({-1, 1}) do
        for _, szSign in ipairs({-1, 1}) do
          local corner = cf:PointToWorldSpace(Vector3.new(half.X * sx, half.Y * sy, half.Z * szSign))
          if corner.Y < minY then minY = corner.Y end
        end
      end
    end
  elseif d:IsA("Motor6D") then
    motors += 1
  elseif d:IsA("WeldConstraint") then
    welds += 1
  end
end

assert(parts >= 25, "FAIL: Too few BaseParts (" .. parts .. ")")
assert(motors >= 5, "FAIL: Too few Motor6D joints (" .. motors .. ")")
assert(welds >= 15, "FAIL: Too few WeldConstraints (" .. welds .. ")")
assert(neonCount >= 2, "FAIL: Missing Neon magma/eye accents")
assert(studCount >= 10, "FAIL: Missing Glacier + 2022 Stud parts")
assert(math.abs(minY) <= 0.1, string.format("FAIL: Grounding off (minY=%.3f)", minY))

return string.format("PASS | parts=%d motors=%d welds=%d stud=%d neon=%d minY=%.3f", parts, motors, welds, studCount, neonCount, minY)
```
