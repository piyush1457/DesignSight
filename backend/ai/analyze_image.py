import os
import sys
import json
from PIL import Image
from transformers import BlipProcessor, BlipForConditionalGeneration
from ultralytics import YOLO

UPLOADS_DIR = os.path.join(os.path.dirname(__file__), '../uploads')
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'feedback_json')
os.makedirs(OUTPUT_DIR, exist_ok=True)

# BLIP captioning
processor = BlipProcessor.from_pretrained("Salesforce/blip-image-captioning-base")
model_blip = BlipForConditionalGeneration.from_pretrained("Salesforce/blip-image-captioning-base")

# YOLO detection
model_yolo = YOLO("yolov8n.pt")

def analyze_image(image_path):
    img = Image.open(image_path).convert('RGB')

    # Caption
    inputs = processor(img, return_tensors="pt")
    out = model_blip.generate(**inputs)
    caption = processor.decode(out[0], skip_special_tokens=True)

    # YOLO detection
    results = model_yolo(image_path)
    detections = []
    for r in results:
        boxes = r.boxes.xyxy.cpu().numpy()
        confs = r.boxes.conf.cpu().numpy()
        classes = r.boxes.cls.cpu().numpy()
        names = r.names  # YOLO class names

        for box, conf, cls in zip(boxes, confs, classes):
            x1, y1, x2, y2 = box
            w, h = int(x2 - x1), int(y2 - y1)
            label = names[int(cls)]

            # Example severity logic
            severity = "low"
            if conf < 0.3:
                severity = "low"
            elif w * h > 5000:  # large area
                severity = "high"
            else:
                severity = "medium"

            # Example explanation & recommendations
            explanation = f"Detected a {label} with confidence {conf:.2f}. " \
                          f"Size: {w}x{h}. May affect layout or usability."

            recommendations = [
                "Ensure proper alignment with surrounding elements",
                "Maintain sufficient padding and spacing",
                "Check responsiveness on smaller screens"
            ]

            roles = ["designer", "developer"]
            if label in ["person", "face"]:
                roles.append("QA (Accessibility)")

            detections.append({
                "bbox": [int(x1), int(y1), w, h],
                "label": label,
                "severity": severity,
                "explanation": explanation,
                "recommendations": recommendations,
                "roles": roles
            })

    feedback = {
        "image": os.path.basename(image_path),
        "caption": caption,
        "detections": detections
    }

    # Save JSON per image
    out_file = os.path.join(OUTPUT_DIR, os.path.basename(image_path) + '.json')
    with open(out_file, 'w') as f:
        json.dump(feedback, f, indent=2)

    print(f"Feedback saved to {out_file}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("No image path provided")
        sys.exit(1)

    image_path = sys.argv[1]
    analyze_image(image_path)
