// Portable authored map defaults. World settings take precedence.
import {CITY_MAP,UNDERGROUND_MAP} from './layers.mjs';
// Both sheets have the same size and scale: a tunnel lies right below its street.
const cityScale={a:[29.330793497560727,95.53932206498152],b:[9.885535003189162,95.53932206498152],feet:1000};
export const defaultMaps={
  [CITY_MAP]:{color:'#a94328',size:25,calibration:cityScale},
  [UNDERGROUND_MAP]:{color:'#3f6f72',size:25,calibration:cityScale}
};
