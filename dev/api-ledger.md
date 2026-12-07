# マイクラAPIの使用台帳

`node dev/tools/api-ledger.mjs scripts > dev/api-ledger.md` で作り直す。`check_api_ledger.mjs` が、ここに無い新しい使い方を見つけると失敗する。
マイクラ本体のアップデートの更新情報と、この表を見比べて、影響のある所を先に直す。

## import @minecraft/server

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `world` | 47 | 47 | common/bi.js, economy/account.js, economy/bank.js ほか |
| `system` | 23 | 23 | diag/errors-report.js, economy/bank.js, economy/core-guard.js ほか |
| `ItemStack` | 10 | 10 | data/mob-trade-data.js, economy/bank.js, economy/exchange.js ほか |
| `BlockPermutation` | 2 | 2 | economy/core-guard.js, estates/dungeon.js |
| `BlockVolume` | 1 | 1 | estates/dungeon.js |
| `EnchantmentTypes` | 1 | 1 | economy/bank.js |
| `EquipmentSlot` | 1 | 1 | economy/freshness.js |

## import @minecraft/server-ui

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `ActionFormData` | 25 | 25 | common/forms.js, estates/build-menu.js, estates/elevator.js ほか |
| `ModalFormData` | 9 | 9 | estates/build-menu.js, ui/core-menu.js, ui/exchange-menu.js ほか |

## class

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `ItemStack` | 17 | 6 | estates/estates.js, estates/grade.js, villages/engine.js ほか |
| `BlockPermutation` | 14 | 5 | estates/elevator.js, estates/estates.js, villages/farm.js ほか |
| `BlockVolume` | 9 | 3 | villages/engine.js, villages/stock.js, villages/villages.js |

## call

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `world.getDay()` | 87 | 40 | economy/account.js, economy/bank.js, economy/calendar.js ほか |
| `world.setDynamicProperty()` | 73 | 38 | common/bi.js, common/start.js, economy/account.js ほか |
| `world.getDynamicProperty()` | 70 | 35 | common/bi.js, common/start.js, economy/account.js ほか |
| `system.run()` | 39 | 16 | commands/dev-commands.js, common/ready.js, economy/core-guard.js ほか |
| `system.runInterval()` | 38 | 23 | common/forms.js, diag/perf.js, economy/calendar.js ほか |
| `world.getDimension()` | 35 | 16 | economy/core-guard.js, economy/private-shulker-guard.js, economy/private-shulker.js ほか |
| `world.getAllPlayers()` | 27 | 13 | common/bi.js, diag/report.js, economy/calendar.js ほか |
| `system.runJob()` | 13 | 8 | economy/bank.js, estates/build-menu.js, estates/demolish.js ほか |
| `world.getPlayers()` | 13 | 11 | economy/bank.js, economy/exchange.js, economy/freshness.js ほか |
| `system.runTimeout()` | 9 | 6 | commands/dev-commands.js, economy/core-guard.js, economy/id-audit.js ほか |
| `system.clearRun()` | 7 | 6 | common/forms.js, estates/build-menu.js, estates/demolish.js ほか |
| `world.getDynamicPropertyIds()` | 5 | 4 | commands/dev-commands.js, economy/core-guard.js, economy/core-registry.js ほか |
| `world.getTimeOfDay()` | 3 | 2 | villages/villager.js, villages/villages.js |
| `world.getDynamicPropertyTotalByteCount()` | 2 | 1 | commands/dev-commands.js |
| `world.sendMessage()` | 1 | 1 | estates/elevator.js |

## event

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `system.afterEvents.scriptEventReceive` | 17 | 17 | commands/dev-commands.js, diag/errors-report.js, economy/calendar.js ほか |
| `world.beforeEvents.playerInteractWithBlock` | 12 | 10 | economy/core-guard.js, economy/private-shulker-guard.js, estates/boot.js ほか |
| `world.afterEvents.playerSpawn` | 8 | 8 | economy/bank.js, economy/core-guard.js, economy/exchange.js ほか |
| `world.beforeEvents.explosion` | 3 | 3 | economy/core-guard.js, economy/private-shulker-guard.js, villages/villages.js |
| `world.beforeEvents.playerBreakBlock` | 3 | 3 | economy/core-guard.js, economy/private-shulker-guard.js, villages/villages.js |
| `world.afterEvents.entityDie` | 2 | 1 | economy/insurance.js |
| `world.afterEvents.playerPlaceBlock` | 2 | 2 | main.js, villages/villages.js |
| `world.afterEvents.playerBreakBlock` | 1 | 1 | main.js |
| `world.afterEvents.worldLoad` | 1 | 1 | common/ready.js |

## component

| 名前 | 回数 | ファイル数 | 主な場所 |
|---|---:|---:|---|
| `minecraft:inventory` | 18 | 11 | economy/bank.js, economy/carry.js, economy/exchange.js ほか |
| `inventory` | 10 | 7 | economy/carry.js, economy/freshness.js, economy/pb.js ほか |
| `minecraft:sign` | 5 | 3 | estates/elevator.js, estates/estates.js, villages/warehouse.js |
| `minecraft:enchantable` | 3 | 3 | economy/bank.js, economy/variant-items.js, estates/mine.js |
| `minecraft:is_baby` | 2 | 2 | ui/core-menu.js, villages/stock.js |
| `minecraft:item` | 2 | 2 | trader/wandering-trader.js, villages/warehouse.js |
| `equippable` | 1 | 1 | economy/freshness.js |
| `minecraft:is_tamed` | 1 | 1 | trader/wandering-trader.js |
| `minecraft:potion` | 1 | 1 | economy/variant-items.js |
| `minecraft:variant` | 1 | 1 | villages/villager.js |

