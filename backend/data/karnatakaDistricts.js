// Karnataka districts matching the 2020 soil moisture dataset (plus Vijayanagara)
// with approximate district headquarters coordinates for live weather queries.
//This is used in scrolled  down menu
export const KARNATAKA_DISTRICTS = [
  { name: 'BAGALKOT', label: 'Bagalkot', kannada: 'ಬಾಗಲಕೋಟೆ', lat: 16.185, lon: 75.696 },
  { name: 'BANGALORE', label: 'Bengaluru Urban', kannada: 'ಬೆಂಗಳೂರು ನಗರ', lat: 12.9716, lon: 77.5946 },
  { name: 'BANGALORE RURAL', label: 'Bengaluru Rural', kannada: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', lat: 13.2846, lon: 77.3812 },
  { name: 'BELGAUM', label: 'Belagavi (Belgaum)', kannada: 'ಬೆಳಗಾವಿ', lat: 15.8497, lon: 74.4977 },
  { name: 'BELLARY', label: 'Ballari (Bellary)', kannada: 'ಬಳ್ಳಾರಿ', lat: 15.1394, lon: 76.9214 },
  { name: 'BIDAR', label: 'Bidar', kannada: 'ಬೀದರ್', lat: 17.9104, lon: 77.5199 },
  { name: 'BIJAPUR', label: 'Vijayapura (Bijapur)', kannada: 'ವಿಜಯಪುರ', lat: 16.8302, lon: 75.71 },
  { name: 'CHAMRAJNAGAR', label: 'Chamarajanagar', kannada: 'ಚಾಮರಾಜನಗರ', lat: 11.9261, lon: 76.9437 },
  { name: 'CHIKKABALLAPURA', label: 'Chikkaballapura', kannada: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', lat: 13.4355, lon: 77.7315 },
  { name: 'CHIKMAGALUR', label: 'Chikkamagaluru', kannada: 'ಚಿಕ್ಕಮಗಳೂರು', lat: 13.3161, lon: 75.772 },
  { name: 'CHITRADURGA', label: 'Chitradurga', kannada: 'ಚಿತ್ರದುರ್ಗ', lat: 14.2251, lon: 76.398 },
  { name: 'DAKSHINA KANNADA', label: 'Dakshina Kannada', kannada: 'ದಕ್ಷಿಣ ಕನ್ನಡ', lat: 12.9141, lon: 74.856 },
  { name: 'DAVANAGERE', label: 'Davanagere', kannada: 'ದಾವಣಗೆರೆ', lat: 14.4644, lon: 75.9218 },
  { name: 'DHARWAD', label: 'Dharwad', kannada: 'ಧಾರವಾಡ', lat: 15.4589, lon: 75.0078 },
  { name: 'GADAG', label: 'Gadag', kannada: 'ಗದಗ', lat: 15.4315, lon: 75.6355 },
  { name: 'GULBARGA', label: 'Kalaburagi (Gulbarga)', kannada: 'ಕಲಬುರಗಿ', lat: 17.3297, lon: 76.8343 },
  { name: 'HASSAN', label: 'Hassan', kannada: 'ಹಾಸನ', lat: 13.0033, lon: 76.1004 },
  { name: 'HAVERI', label: 'Haveri', kannada: 'ಹಾವೇರಿ', lat: 14.7951, lon: 75.3991 },
  { name: 'KODAGU', label: 'Kodagu (Coorg)', kannada: 'ಕೊಡಗು', lat: 12.3375, lon: 75.8069 },
  { name: 'KOLAR', label: 'Kolar', kannada: 'ಕೋಲಾರ', lat: 13.1362, lon: 78.1291 },
  { name: 'KOPPAL', label: 'Koppal', kannada: 'ಕೊಪ್ಪಳ', lat: 15.3547, lon: 76.1548 },
  { name: 'MANDYA', label: 'Mandya', kannada: 'ಮಂಡ್ಯ', lat: 12.5218, lon: 76.8951 },
  { name: 'MYSORE', label: 'Mysuru (Mysore)', kannada: 'ಮೈಸೂರು', lat: 12.2958, lon: 76.6394 },
  { name: 'RAICHUR', label: 'Raichur', kannada: 'ರಾಯಚೂರು', lat: 16.212, lon: 77.3439 },
  { name: 'RAMANAGARA', label: 'Ramanagara', kannada: 'ರಾಮನಗರ', lat: 12.715, lon: 77.2813 },
  { name: 'SHIMOGA', label: 'Shivamogga (Shimoga)', kannada: 'ಶಿವಮೊಗ್ಗ', lat: 13.9299, lon: 75.5681 },
  { name: 'TUMKUR', label: 'Tumakuru (Tumkur)', kannada: 'ತುಮಕೂರು', lat: 13.3379, lon: 77.1173 },
  { name: 'UDUPI', label: 'Udupi', kannada: 'ಉಡುಪಿ', lat: 13.3409, lon: 74.7421 },
  { name: 'UTTARA KANNADA', label: 'Uttara Kannada', kannada: 'ಉತ್ತರ ಕನ್ನಡ', lat: 14.8, lon: 74.13 },
  { name: 'YADGIR', label: 'Yadgir', kannada: 'ಯಾದಗಿರಿ', lat: 16.77, lon: 77.137 },
];

export function findDistrict(query) {
  if (!query) return KARNATAKA_DISTRICTS[22]; // Mysuru default
  const q = query.trim().toUpperCase();
  return (
    KARNATAKA_DISTRICTS.find(
      (d) => d.name === q || d.label.toUpperCase().includes(q) || d.kannada === query.trim()
    ) || KARNATAKA_DISTRICTS[22]
  );
}
