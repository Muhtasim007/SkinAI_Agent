# Dataset Adapter Format - Calibration & Uncertainty

To evaluate the local visual pipeline or run uncertainty calibration on custom images, structure your JSON files as an array of items matching this format:

```json
{
  "imagePath": "path/to/image.jpg",
  "severityLabel": "MODERATE",
  "lesionCounts": {
    "comedones": 12,
    "papules": 8,
    "pustules": 2,
    "nodules": 0
  },
  "metadata": {
    "dataset": "ACNE04-v2",
    "itaValue": null
  }
}
```

## Schema Fields
* `imagePath`: absolute or relative local path to the raw JPEG scan file.
* `severityLabel`: Ground-truth acne severity grade (`MILD`, `MODERATE`, `SEVERE`, `VERY_SEVERE`).
* `lesionCounts`: Sub-parameter counts for comedones, papules, pustules, and deep nodules.
* `metadata.itaValue`: Optional individual typology angle (ITA) numeric skin color metric.
