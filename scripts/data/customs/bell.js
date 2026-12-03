// 制作物データ: custom:bell (Village Library の層テキスト形式。回転・素材集計は estates/customs.js)
export default {
 "id": "custom:bell",
 "no": "02",
 "name": "鐘",
 "w": 3,
 "h": 6,
 "d": 1,
 "depth": 0,
 "palette": {
  "A": [
   "minecraft:andesite_wall",
   {
    "wall_connection_type_east": "none",
    "wall_connection_type_north": "none",
    "wall_connection_type_south": "none",
    "wall_connection_type_west": "none",
    "wall_post_bit": true
   }
  ],
  "B": [
   "minecraft:birch_fence",
   {
    "minecraft:connection_east": false,
    "minecraft:connection_north": false,
    "minecraft:connection_south": false,
    "minecraft:connection_west": false
   }
  ],
  "C": [
   "minecraft:bell",
   {
    "attachment": "hanging",
    "direction": 2,
    "toggle_bit": true
   }
  ],
  "D": [
   "minecraft:andesite_stairs",
   {
    "minecraft:corner": "none",
    "upside_down_bit": false,
    "weirdo_direction": 0
   }
  ],
  "E": [
   "minecraft:andesite_wall",
   {
    "wall_connection_type_east": "tall",
    "wall_connection_type_north": "none",
    "wall_connection_type_south": "none",
    "wall_connection_type_west": "tall",
    "wall_post_bit": false
   }
  ],
  "F": [
   "minecraft:andesite_stairs",
   {
    "minecraft:corner": "none",
    "upside_down_bit": false,
    "weirdo_direction": 1
   }
  ],
  "G": [
   "minecraft:andesite_slab",
   {
    "minecraft:vertical_half": "bottom"
   }
  ]
 },
 "layers": [
  [
   "A.A"
  ],
  [
   "B.B"
  ],
  [
   "B.B"
  ],
  [
   "BCB"
  ],
  [
   "DEF"
  ],
  [
   ".G."
  ]
 ],
 "extras": [
  [
   "vlib_bell_bell",
   1,
   3,
   0,
   1,
   1
  ]
 ]
};
