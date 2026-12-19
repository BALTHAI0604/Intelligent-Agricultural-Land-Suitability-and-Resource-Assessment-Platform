# Dataset

## Crop Recommendation Dataset

- **File:** `crop_recommendation.csv`
- **Source:** Public Crop Recommendation dataset (commonly distributed as `crop_recommendation.csv`, originally popularized via Kaggle/Harvestify community datasets). A copy is downloaded from the Harvestify project data repository for reproducibility:
  https://github.com/Gladiator07/Harvestify/blob/master/Data-processed/crop_recommendation.csv
- **License/usage note:** The dataset is widely used for educational ML projects. Verify the upstream license/terms before commercial use. This project uses it for academic/final-year demonstration purposes.
- **Rows:** 2200 (100 samples per crop label)
- **Features:** `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`
- **Label:** `label` (crop name)

### Crops present (22)
apple, banana, blackgram, chickpea, coconut, coffee, cotton, grapes, jute, kidneybeans, lentil, maize, mango, mothbeans, mungbean, muskmelon, orange, papaya, pigeonpeas, pomegranate, rice, watermelon

### Important limitation
The model only recommends crops that exist in this dataset. It does **not** include every Tamil Nadu crop (for example sugarcane is not in this dataset). The UI clearly shows this limitation and only displays supported crops.
