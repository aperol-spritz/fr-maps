// Portable authored map defaults. World settings take precedence.
import {CITY_MAP,UNDERGROUND_MAP,BALDURS_GATE_MAP,EVERLUND_MAP,HIGH_FOREST_MAP} from './layers.mjs';
// Both sheets have the same size and scale: a tunnel lies right below its street.
const cityScale={a:[29.330793497560727,95.53932206498152],b:[9.885535003189162,95.53932206498152],feet:1000};
export const defaultMaps={
  [CITY_MAP]:{color:'#a94328',size:25,calibration:cityScale},
  [UNDERGROUND_MAP]:{color:'#3f6f72',size:25,calibration:cityScale},
  // The plan is 2700 units wide, and 192 of them make 1000 feet.
  [BALDURS_GATE_MAP]:{color:'#a94328',size:13,calibration:{a:[40,60],b:[47.1111,60],feet:1000}},
  // Fitted to the published plan of the city: 500 feet make 644 of 4096 units.
  [EVERLUND_MAP]:{color:'#a94328',size:18,calibration:{a:[40,95],b:[71.45,95],feet:1000}},
  // Fitted to the known roads: Everlund to Yartar 270 miles, to Sundabar 170, to
  // Silverymoon 50. The mark is 100 miles long.
  [HIGH_FOREST_MAP]:{color:'#a94328',size:20,calibration:{a:[40,97],b:[55.87,97],feet:528000}}
};
