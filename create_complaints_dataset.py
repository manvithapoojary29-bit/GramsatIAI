
import csv
from pathlib import Path
from itertools import product

output = Path("datasets/village_complaints.csv")

categories = {
    "Water Supply": {
        "en": {
            "places": ["our village", "our street", "our ward", "our locality", "our area"],
            "problems": ["water supply has stopped", "the drinking water is dirty",
                         "the water pressure is very low", "the public tap is damaged",
                         "water has not arrived for several days"],
            "impacts": ["families cannot get drinking water", "children are affected",
                        "residents must travel far for water", "daily activities are difficult",
                        "elderly people are struggling"],
            "requests": ["Please restore the water supply",
                         "Please repair the water pipeline",
                         "Please provide clean drinking water",
                         "Please inspect the water connection",
                         "Please resolve this issue soon"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ", "ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ", "ನಮ್ಮ ವಾರ್ಡ್‌ನಲ್ಲಿ",
                       "ನಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ", "ನಮ್ಮ ಊರಿನಲ್ಲಿ"],
            "problems": ["ನೀರಿನ ಸರಬರಾಜು ನಿಂತಿದೆ", "ಕುಡಿಯುವ ನೀರು ಕಲುಷಿತವಾಗಿದೆ",
                         "ನೀರಿನ ಒತ್ತಡ ತುಂಬಾ ಕಡಿಮೆಯಾಗಿದೆ", "ಸಾರ್ವಜನಿಕ ನಲ್ಲಿಯು ಹಾಳಾಗಿದೆ",
                         "ಹಲವು ದಿನಗಳಿಂದ ನೀರು ಬರುತ್ತಿಲ್ಲ"],
            "impacts": ["ಕುಟುಂಬಗಳಿಗೆ ಕುಡಿಯುವ ನೀರು ಸಿಗುತ್ತಿಲ್ಲ", "ಮಕ್ಕಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಜನರು ದೂರದಿಂದ ನೀರು ತರಬೇಕಾಗಿದೆ", "ದೈನಂದಿನ ಕೆಲಸಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ವಯಸ್ಸಾದವರಿಗೆ ಸಮಸ್ಯೆಯಾಗಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ನೀರಿನ ಸರಬರಾಜನ್ನು ಪುನಃ ಆರಂಭಿಸಿ",
                         "ದಯವಿಟ್ಟು ನೀರಿನ ಪೈಪ್ ದುರಸ್ತಿ ಮಾಡಿ",
                         "ದಯವಿಟ್ಟು ಶುದ್ಧ ಕುಡಿಯುವ ನೀರು ಒದಗಿಸಿ",
                         "ದಯವಿಟ್ಟು ನೀರಿನ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ",
                         "ದಯವಿಟ್ಟು ಸಮಸ್ಯೆಯನ್ನು ಶೀಘ್ರ ಪರಿಹರಿಸಿ"]
        }
    },
    "Roads": {
        "en": {
            "places": ["our village road", "the main road", "the school road",
                       "the market road", "our street"],
            "problems": ["has many potholes", "is badly damaged",
                         "has not been repaired", "is flooded after rain",
                         "has become unsafe for vehicles"],
            "impacts": ["school children face difficulty", "vehicles are getting damaged",
                        "people struggle to travel", "ambulances cannot pass easily",
                        "commuters face delays"],
            "requests": ["Please repair the road", "Please fill the potholes",
                         "Please inspect the damaged road", "Please improve drainage",
                         "Please take action soon"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದ ರಸ್ತೆ", "ಮುಖ್ಯ ರಸ್ತೆ", "ಶಾಲೆಯ ರಸ್ತೆ",
                       "ಮಾರುಕಟ್ಟೆ ರಸ್ತೆ", "ನಮ್ಮ ಬೀದಿ"],
            "problems": ["ಅನೇಕ ಗುಂಡಿಗಳಿವೆ", "ತುಂಬಾ ಹಾಳಾಗಿದೆ",
                         "ದುರಸ್ತಿ ಮಾಡಲಾಗಿಲ್ಲ", "ಮಳೆಯ ನಂತರ ನೀರು ತುಂಬುತ್ತದೆ",
                         "ವಾಹನಗಳಿಗೆ ಅಪಾಯಕಾರಿಯಾಗಿದೆ"],
            "impacts": ["ಶಾಲಾ ಮಕ್ಕಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತದೆ", "ವಾಹನಗಳು ಹಾನಿಗೊಳಗಾಗುತ್ತಿವೆ",
                        "ಜನರಿಗೆ ಪ್ರಯಾಣಿಸಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ", "ಆಂಬ್ಯುಲೆನ್ಸ್ ಸಂಚಾರಕ್ಕೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಪ್ರಯಾಣಿಕರು ವಿಳಂಬ ಅನುಭವಿಸುತ್ತಿದ್ದಾರೆ"],
            "requests": ["ದಯವಿಟ್ಟು ರಸ್ತೆಯನ್ನು ದುರಸ್ತಿ ಮಾಡಿ", "ದಯವಿಟ್ಟು ಗುಂಡಿಗಳನ್ನು ಮುಚ್ಚಿ",
                         "ದಯವಿಟ್ಟು ಹಾಳಾದ ರಸ್ತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ", "ದಯವಿಟ್ಟು ಚರಂಡಿ ವ್ಯವಸ್ಥೆ ಸುಧಾರಿಸಿ",
                         "ದಯವಿಟ್ಟು ಶೀಘ್ರ ಕ್ರಮ ಕೈಗೊಳ್ಳಿ"]
        }
    },
    "Electricity": {
        "en": {
            "places": ["our village", "our street", "our ward", "our houses", "our locality"],
            "problems": ["there is no electricity", "power cuts happen frequently",
                         "the streetlights are not working", "a power pole is damaged",
                         "voltage is very low"],
            "impacts": ["students cannot study at night", "household work is affected",
                        "small businesses are losing work", "the street is unsafe at night",
                        "electrical appliances are affected"],
            "requests": ["Please restore electricity", "Please repair the streetlights",
                         "Please inspect the power pole", "Please fix the voltage problem",
                         "Please resolve the frequent power cuts"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ", "ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ", "ನಮ್ಮ ವಾರ್ಡ್‌ನಲ್ಲಿ",
                       "ನಮ್ಮ ಮನೆಗಳಲ್ಲಿ", "ನಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ"],
            "problems": ["ವಿದ್ಯುತ್ ಇಲ್ಲ", "ಪದೇ ಪದೇ ವಿದ್ಯುತ್ ಕಡಿತವಾಗುತ್ತಿದೆ",
                         "ಬೀದಿ ದೀಪಗಳು ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ", "ವಿದ್ಯುತ್ ಕಂಬ ಹಾಳಾಗಿದೆ",
                         "ವೋಲ್ಟೇಜ್ ತುಂಬಾ ಕಡಿಮೆಯಾಗಿದೆ"],
            "impacts": ["ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ರಾತ್ರಿ ಓದಲು ಆಗುತ್ತಿಲ್ಲ", "ಮನೆಯ ಕೆಲಸಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಸಣ್ಣ ವ್ಯಾಪಾರಿಗಳಿಗೆ ನಷ್ಟವಾಗುತ್ತಿದೆ", "ರಾತ್ರಿ ರಸ್ತೆ ಸುರಕ್ಷಿತವಾಗಿಲ್ಲ",
                        "ವಿದ್ಯುತ್ ಉಪಕರಣಗಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ವಿದ್ಯುತ್ ಮರುಸ್ಥಾಪಿಸಿ", "ದಯವಿಟ್ಟು ಬೀದಿ ದೀಪಗಳನ್ನು ದುರಸ್ತಿ ಮಾಡಿ",
                         "ದಯವಿಟ್ಟು ವಿದ್ಯುತ್ ಕಂಬ ಪರಿಶೀಲಿಸಿ", "ದಯವಿಟ್ಟು ವೋಲ್ಟೇಜ್ ಸಮಸ್ಯೆ ಸರಿಪಡಿಸಿ",
                         "ದಯವಿಟ್ಟು ವಿದ್ಯುತ್ ಕಡಿತ ಸಮಸ್ಯೆ ಪರಿಹರಿಸಿ"]
        }
    },
    "Sanitation": {
        "en": {
            "places": ["our village", "our street", "the public area",
                       "near the school", "near the market"],
            "problems": ["garbage is not collected", "drains are overflowing",
                         "waste is dumped in the open", "the public toilet is dirty",
                         "stagnant water is collecting"],
            "impacts": ["bad smell is spreading", "mosquitoes are increasing",
                        "residents are facing health concerns", "the area looks unhygienic",
                        "children are affected"],
            "requests": ["Please arrange garbage collection", "Please clean the drains",
                         "Please remove the waste", "Please clean the public toilet",
                         "Please clear the stagnant water"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ", "ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ", "ಸಾರ್ವಜನಿಕ ಸ್ಥಳದಲ್ಲಿ",
                       "ಶಾಲೆಯ ಹತ್ತಿರ", "ಮಾರುಕಟ್ಟೆಯ ಹತ್ತಿರ"],
            "problems": ["ಕಸ ಸಂಗ್ರಹಿಸಲಾಗುತ್ತಿಲ್ಲ", "ಚರಂಡಿಗಳು ತುಂಬಿ ಹರಿಯುತ್ತಿವೆ",
                         "ತೆರೆದ ಸ್ಥಳದಲ್ಲಿ ಕಸ ಹಾಕಲಾಗುತ್ತಿದೆ", "ಸಾರ್ವಜನಿಕ ಶೌಚಾಲಯ ಅಶುಚಿಯಾಗಿದೆ",
                         "ನಿಂತ ನೀರು ಸಂಗ್ರಹವಾಗುತ್ತಿದೆ"],
            "impacts": ["ಕೆಟ್ಟ ವಾಸನೆ ಹರಡುತ್ತಿದೆ", "ಸೊಳ್ಳೆಗಳು ಹೆಚ್ಚಾಗುತ್ತಿವೆ",
                        "ಜನರಿಗೆ ಆರೋಗ್ಯದ ತೊಂದರೆಯ ಆತಂಕವಿದೆ", "ಪ್ರದೇಶ ಸ್ವಚ್ಛವಾಗಿಲ್ಲ",
                        "ಮಕ್ಕಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ಕಸ ಸಂಗ್ರಹಿಸಿ", "ದಯವಿಟ್ಟು ಚರಂಡಿಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ",
                         "ದಯವಿಟ್ಟು ಕಸವನ್ನು ತೆಗೆದುಹಾಕಿ", "ದಯವಿಟ್ಟು ಸಾರ್ವಜನಿಕ ಶೌಚಾಲಯ ಸ್ವಚ್ಛಗೊಳಿಸಿ",
                         "ದಯವಿಟ್ಟು ನಿಂತ ನೀರನ್ನು ತೆರವುಗೊಳಿಸಿ"]
        }
    },
    "Agriculture": {
        "en": {
            "places": ["our farm", "our village fields", "the irrigation area",
                       "our farmland", "near our fields"],
            "problems": ["irrigation water is unavailable", "crop damage has occurred",
                         "the farm pump is not working", "farmers cannot get seeds on time",
                         "the irrigation channel is damaged"],
            "impacts": ["crops are drying", "farmers are facing losses",
                        "cultivation work is delayed", "the harvest is affected",
                        "farm work has stopped"],
            "requests": ["Please inspect the irrigation facility",
                         "Please provide information about crop assistance",
                         "Please repair the farm pump",
                         "Please help farmers obtain seeds",
                         "Please repair the irrigation channel"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಹೊಲದಲ್ಲಿ", "ನಮ್ಮ ಗ್ರಾಮದ ಜಮೀನುಗಳಲ್ಲಿ", "ನೀರಾವರಿ ಪ್ರದೇಶದಲ್ಲಿ",
                       "ನಮ್ಮ ಕೃಷಿ ಭೂಮಿಯಲ್ಲಿ", "ನಮ್ಮ ಹೊಲಗಳ ಹತ್ತಿರ"],
            "problems": ["ನೀರಾವರಿಗೆ ನೀರು ಲಭ್ಯವಿಲ್ಲ", "ಬೆಳೆ ಹಾನಿಯಾಗಿದೆ",
                         "ಕೃಷಿ ಪಂಪ್ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ", "ರೈತರಿಗೆ ಸಮಯಕ್ಕೆ ಬೀಜ ಸಿಗುತ್ತಿಲ್ಲ",
                         "ನೀರಾವರಿ ಕಾಲುವೆ ಹಾಳಾಗಿದೆ"],
            "impacts": ["ಬೆಳೆಗಳು ಒಣಗುತ್ತಿವೆ", "ರೈತರಿಗೆ ನಷ್ಟವಾಗುತ್ತಿದೆ",
                        "ಕೃಷಿ ಕೆಲಸ ವಿಳಂಬವಾಗುತ್ತಿದೆ", "ಸುಗ್ಗಿಯ ಮೇಲೆ ಪರಿಣಾಮವಾಗಿದೆ",
                        "ಕೃಷಿ ಕೆಲಸ ನಿಂತಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ನೀರಾವರಿ ಸೌಲಭ್ಯ ಪರಿಶೀಲಿಸಿ",
                         "ದಯವಿಟ್ಟು ಬೆಳೆ ಸಹಾಯದ ಮಾಹಿತಿ ನೀಡಿ",
                         "ದಯವಿಟ್ಟು ಕೃಷಿ ಪಂಪ್ ದುರಸ್ತಿ ಮಾಡಿ",
                         "ದಯವಿಟ್ಟು ರೈತರಿಗೆ ಬೀಜ ಒದಗಿಸಲು ಸಹಾಯ ಮಾಡಿ",
                         "ದಯವಿಟ್ಟು ನೀರಾವರಿ ಕಾಲುವೆ ದುರಸ್ತಿ ಮಾಡಿ"]
        }
    },
    "Healthcare": {
        "en": {
            "places": ["our village", "the local PHC", "our health centre",
                       "our area", "the nearby clinic"],
            "problems": ["the health centre lacks medicines", "the doctor is unavailable",
                         "the ambulance service is delayed", "the clinic has no basic facilities",
                         "medical staff are not available"],
            "impacts": ["patients must travel far", "elderly residents are affected",
                        "treatment is delayed", "families face difficulty",
                        "emergency patients are affected"],
            "requests": ["Please arrange essential medicines",
                         "Please provide a doctor",
                         "Please improve ambulance service",
                         "Please inspect the health centre",
                         "Please arrange medical staff"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ", "ಸ್ಥಳೀಯ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರದಲ್ಲಿ",
                       "ನಮ್ಮ ಆರೋಗ್ಯ ಕೇಂದ್ರದಲ್ಲಿ", "ನಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ", "ಹತ್ತಿರದ ಕ್ಲಿನಿಕ್‌ನಲ್ಲಿ"],
            "problems": ["ಆರೋಗ್ಯ ಕೇಂದ್ರದಲ್ಲಿ ಔಷಧಿಗಳ ಕೊರತೆಯಿದೆ", "ವೈದ್ಯರು ಲಭ್ಯವಿಲ್ಲ",
                         "ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆ ವಿಳಂಬವಾಗುತ್ತಿದೆ", "ಕ್ಲಿನಿಕ್‌ನಲ್ಲಿ ಮೂಲ ಸೌಲಭ್ಯಗಳಿಲ್ಲ",
                         "ವೈದ್ಯಕೀಯ ಸಿಬ್ಬಂದಿ ಲಭ್ಯವಿಲ್ಲ"],
            "impacts": ["ರೋಗಿಗಳು ದೂರ ಪ್ರಯಾಣಿಸಬೇಕಾಗಿದೆ", "ವಯಸ್ಸಾದವರಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಚಿಕಿತ್ಸೆ ವಿಳಂಬವಾಗುತ್ತಿದೆ", "ಕುಟುಂಬಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ತುರ್ತು ರೋಗಿಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ಅಗತ್ಯ ಔಷಧಿಗಳನ್ನು ಒದಗಿಸಿ",
                         "ದಯವಿಟ್ಟು ವೈದ್ಯರನ್ನು ನೇಮಿಸಿ",
                         "ದಯವಿಟ್ಟು ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆ ಸುಧಾರಿಸಿ",
                         "ದಯವಿಟ್ಟು ಆರೋಗ್ಯ ಕೇಂದ್ರ ಪರಿಶೀಲಿಸಿ",
                         "ದಯವಿಟ್ಟು ವೈದ್ಯಕೀಯ ಸಿಬ್ಬಂದಿ ಒದಗಿಸಿ"]
        }
    },
    "Education": {
        "en": {
            "places": ["our village school", "the government school",
                       "our school", "the local college", "the school building"],
            "problems": ["classrooms are damaged", "teachers are unavailable",
                         "drinking water is not available", "toilets are not maintained",
                         "students lack learning materials"],
            "impacts": ["students cannot learn comfortably", "children face difficulty",
                        "attendance is affected", "students' safety is a concern",
                        "learning is interrupted"],
            "requests": ["Please repair the classrooms",
                         "Please arrange teachers",
                         "Please provide drinking water",
                         "Please maintain the toilets",
                         "Please provide learning materials"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದ ಶಾಲೆಯಲ್ಲಿ", "ಸರ್ಕಾರಿ ಶಾಲೆಯಲ್ಲಿ",
                       "ನಮ್ಮ ಶಾಲೆಯಲ್ಲಿ", "ಸ್ಥಳೀಯ ಕಾಲೇಜಿನಲ್ಲಿ", "ಶಾಲಾ ಕಟ್ಟಡದಲ್ಲಿ"],
            "problems": ["ತರಗತಿ ಕೊಠಡಿಗಳು ಹಾಳಾಗಿವೆ", "ಶಿಕ್ಷಕರು ಲಭ್ಯವಿಲ್ಲ",
                         "ಕುಡಿಯುವ ನೀರು ಲಭ್ಯವಿಲ್ಲ", "ಶೌಚಾಲಯಗಳನ್ನು ನಿರ್ವಹಿಸುತ್ತಿಲ್ಲ",
                         "ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳ ಕೊರತೆಯಿದೆ"],
            "impacts": ["ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಆರಾಮವಾಗಿ ಕಲಿಯಲು ಆಗುತ್ತಿಲ್ಲ", "ಮಕ್ಕಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಹಾಜರಾತಿಗೆ ಪರಿಣಾಮವಾಗಿದೆ", "ವಿದ್ಯಾರ್ಥಿಗಳ ಸುರಕ್ಷತೆ ಆತಂಕಕಾರಿಯಾಗಿದೆ",
                        "ಕಲಿಕೆಗೆ ಅಡಚಣೆಯಾಗಿದೆ"],
            "requests": ["ದಯವಿಟ್ಟು ತರಗತಿ ಕೊಠಡಿಗಳನ್ನು ದುರಸ್ತಿ ಮಾಡಿ",
                         "ದಯವಿಟ್ಟು ಶಿಕ್ಷಕರನ್ನು ಒದಗಿಸಿ",
                         "ದಯವಿಟ್ಟು ಕುಡಿಯುವ ನೀರು ಒದಗಿಸಿ",
                         "ದಯವಿಟ್ಟು ಶೌಚಾಲಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
                         "ದಯವಿಟ್ಟು ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಒದಗಿಸಿ"]
        }
    },
    "Other": {
        "en": {
            "places": ["our village", "our ward", "our locality",
                       "the public office", "our area"],
            "problems": ["a public facility is damaged", "a government service is delayed",
                         "a public notice is missing", "a local issue remains unresolved",
                         "we need assistance with a civic matter"],
            "impacts": ["residents are facing difficulty", "many families are affected",
                        "people do not know where to get help", "daily activities are affected",
                        "the issue remains unresolved"],
            "requests": ["Please inspect this issue", "Please guide us to the right department",
                         "Please provide the required service", "Please take necessary action",
                         "Please help resolve this matter"]
        },
        "kn": {
            "places": ["ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ", "ನಮ್ಮ ವಾರ್ಡ್‌ನಲ್ಲಿ", "ನಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ",
                       "ಸಾರ್ವಜನಿಕ ಕಚೇರಿಯಲ್ಲಿ", "ನಮ್ಮ ಊರಿನಲ್ಲಿ"],
            "problems": ["ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯ ಹಾಳಾಗಿದೆ", "ಸರ್ಕಾರಿ ಸೇವೆ ವಿಳಂಬವಾಗಿದೆ",
                         "ಸಾರ್ವಜನಿಕ ಪ್ರಕಟಣೆ ಲಭ್ಯವಿಲ್ಲ", "ಸ್ಥಳೀಯ ಸಮಸ್ಯೆ ಇನ್ನೂ ಪರಿಹಾರವಾಗಿಲ್ಲ",
                         "ನಾಗರಿಕ ಸಮಸ್ಯೆಗೆ ಸಹಾಯ ಬೇಕಾಗಿದೆ"],
            "impacts": ["ಜನರಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ", "ಅನೇಕ ಕುಟುಂಬಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ",
                        "ಸಹಾಯ ಎಲ್ಲಿ ಪಡೆಯಬೇಕು ಎಂದು ಜನರಿಗೆ ತಿಳಿದಿಲ್ಲ",
                        "ದೈನಂದಿನ ಕೆಲಸಗಳಿಗೆ ತೊಂದರೆಯಾಗಿದೆ", "ಸಮಸ್ಯೆ ಇನ್ನೂ ಬಗೆಹರಿದಿಲ್ಲ"],
            "requests": ["ದಯವಿಟ್ಟು ಈ ಸಮಸ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ",
                         "ದಯವಿಟ್ಟು ಸಂಬಂಧಿಸಿದ ಇಲಾಖೆಯ ಮಾಹಿತಿ ನೀಡಿ",
                         "ದಯವಿಟ್ಟು ಅಗತ್ಯ ಸೇವೆ ಒದಗಿಸಿ",
                         "ದಯವಿಟ್ಟು ಅಗತ್ಯ ಕ್ರಮ ಕೈಗೊಳ್ಳಿ",
                         "ದಯವಿಟ್ಟು ಈ ಸಮಸ್ಯೆ ಪರಿಹರಿಸಲು ಸಹಾಯ ಮಾಡಿ"]
        }
    }
}

rows = []

for category, languages in categories.items():
    for language, phrases in languages.items():
        combinations = list(product(
            phrases["places"],
            phrases["problems"],
            phrases["impacts"],
            phrases["requests"]
        ))

        # 63 English + 62 Kannada = 125 per category
        count = 63 if language == "en" else 62

        for place, problem, impact, request in combinations[:count]:
            if language == "en":
                complaint = (
                    f"In {place}, {problem}. {impact}. {request}."
                )
            else:
                complaint = (
                    f"{place} {problem}. {impact}. {request}."
                )

            rows.append({
                "complaint_text": complaint,
                "category": category,
                "language": language,
                "source_type": "synthetic"
            })

with open(output, "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(
        f,
        fieldnames=[
            "complaint_text",
            "category",
            "language",
            "source_type"
        ]
    )
    writer.writeheader()
    writer.writerows(rows)

print("Complaints dataset created!")
print("Total examples:", len(rows))
print("Categories:", len(categories))
print("English examples:", sum(r["language"] == "en" for r in rows))
print("Kannada examples:", sum(r["language"] == "kn" for r in rows))
print("Saved to:", output)
