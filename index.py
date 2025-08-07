import os
import time
from flask import Flask, jsonify, send_file, request
from PIL import Image
import zipfile
from flask_cors import CORS
from dotenv import load_dotenv
import openai
from fal_client import SyncClient
from moviepy import ImageClip, concatenate_videoclips, TextClip, CompositeVideoClip
import requests
from io import BytesIO
import random

load_dotenv()

openai.api_key = os.getenv("OPENAI_API_KEY")
fal_key = os.getenv("FAL_KEY")

fal_client = SyncClient()

# Flask app
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://127.0.0.1:5500"}})

def generate_cta_text(base_text):
    """Generate refined structured CTA text including hooks, fillers, bait, and CTA using OpenAI."""
    try:
        
        countries = [
            "Japan", "Canada", "Germany", "India", "Brazil", "Australia", "United States", 
            "France", "South Korea", "Italy", "China", "Mexico", "Norway", "Sweden", "Spain"
        ]
        country = random.choice(countries)
        
        bonus_tips = [
            "Increase water pressure",
            "Clean water makes a difference",
            "Use a shower filter",
            "Regular maintenance is key",
            "Stay hydrated for better skin"
        ]
        formatted_bonus_tips = "\n".join(bonus_tips)

        # Refined prompt with more clarity and detail
        prompt = (
            f"Create a compelling storyline and detailed CTAs for a product based on the following context: {base_text}.\n"
            f"The product is being promoted in {country}. Adjust the CTAs to fit this regional context.\n"
            f"1. Hook Ideas (Choose One):\n"
            f"- Write an engaging hook, a maximum of 20 words, and end it with '...'.\n"
            f"2. Fillers (Three Parts):\n"
            f"- Do NOT start each sentence with 'the'.\n"
            f"- Use '...' when you want to make the reader curious.\n"
            f"- Include relevant work abbreviations but use them naturally and not often (avoid words like 'fr'). Examples: (wfh, otw, asap, btw, ily, hehe).\n"
            f"- Keep the tone casual and energetic.\n"
            f"- Mix professional and casual tones.\n"
            f"- Add relevant emojis: 📜, 💪, 📈.\n\n"
            f"- Explain in simple terms why the product is valuable or how it solves the problem.\n"
            f"- Provide step-by-step reasoning or experiences leading to the product's discovery.\n"
            f"- Highlight the standout features and benefits.\n"f"- Explain in simple terms why the product is valuable or how it solves the problem.\n"
            f"- Provide step-by-step reasoning or experiences leading to the product's discovery.\n"
            f"- Highlight the standout features and benefits.\n"
            f"3. Bait:\n"
            f"- Include one convincing reason why this product is a game changer.\n"
            f"4. Bonus Tips:\n{formatted_bonus_tips}\n"
            f"5. CTA:\n"
            f"- Write a strong, actionable call-to-action encouraging immediate purchase by user and should be convincible by trusting our prodduct or engagement.\n"
            f"Return the output in the following structured format:\n"
            f"Storyline: [Your Storyline Here]\n"
            f"Hook Ideas: [Your Hook Here]\n"
            f"Filler 1: [Filler 1 Here]\n"
            f"Filler 2: [Filler 2 Here]\n"
            f"Filler 3: [Filler 3 Here]\n"
            f"Bait: [Your Bait Here]\n"
            f"Lab tested to remove all chlorine, heavy metals, and other contaminants from your shower water.\n"
            f"Oversized head for spa-like experience.\n"
            f"Bonus Tips:\n{formatted_bonus_tips}\n"
            f"CTA: [Your CTA Here]"
        )

        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a creative assistant generating refined, structured CTAs for marketing purposes."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=1000, 
            temperature=0.7,
        )

        cta_text = response['choices'][0]['message']['content']
        lines = cta_text.splitlines()

        return {
            "storyline": next((line[len("Storyline: "):].strip() for line in lines if line.startswith("Storyline: ")), "N/A"),
            "hook": next((line[len("Hook Ideas: "):].strip() for line in lines if line.startswith("Hook Ideas: ")), "N/A"),
            "fillers": [
                next((line[len("Filler 1: "):].strip() for line in lines if line.startswith("Filler 1: ")), "N/A"),
                next((line[len("Filler 2: "):].strip() for line in lines if line.startswith("Filler 2: ")), "N/A"),
                next((line[len("Filler 3: "):].strip() for line in lines if line.startswith("Filler 3: ")), "N/A"),
            ],
            "bait": next((line[len("Bait: "):].strip() for line in lines if line.startswith("Bait: ")), "N/A"),
            "cta": next((line[len("CTA: "):].strip() for line in lines if line.startswith("CTA: ")), "N/A"),
            "country": country 
        }

    except Exception as e:
        print(f"Error generating CTA text: {e}")
        return {
            "storyline": base_text,
            "hook": "N/A",
            "fillers": ["", "", ""],
            "bait": "",
            "cta": "",
            "country": "N/A"
        }



def generate_image_prompt(base_prompt):
    """Generate refined dynamic image prompts with overlay CTA texts dynamically using random countries and parameters."""
    countries = [
        "Japan", "Canada", "Germany", "India", "Brazil", "Australia", "United States", 
        "France", "South Korea", "Italy", "China", "Mexico", "Norway", "Sweden", "Spain"
    ]
    
    parameters = [
        "Health", "Insurance", "Education", "Dieting", "Workout", "Sleeping", "Health Issues", 
        "Trading", "Investing", "Exploring", "Traveling", "Hiking", "Trekking", "Camping", 
        "Cooking", "Delivering", "Skating", "Sports"
    ]
    
    country = "India"
    country_flag = {
        "Japan": "🇯🇵", "Canada": "🇨🇦", "Germany": "🇩🇪", "India": "🇮🇳", "Brazil": "🇧🇷",
        "Australia": "🇦🇺", "United States": "🇺🇸", "France": "🇫🇷", "South Korea": "🇰🇷",
        "Italy": "🇮🇹", "China": "🇨🇳", "Mexico": "🇲🇽", "Norway": "🇳🇴", "Sweden": "🇸🇪",
        "Spain": "🇪🇸"
    }.get(country, "🌍")
    parameter1, parameter2, parameter3, parameter4 = random.sample(parameters, 4)
    
    return {
        "hook_image": {
            "prompt": f"A young man standing outside a chic, urban {country} building with large, minimalist wooden doors and subtle industrial touches. He is dressed in dark, casual attire, with a thoughtful expression, looking slightly away from the camera. The setting conveys a mix of modern city life and quiet contemplation, under natural daylight softened by shadows from the structure.",
            "overlay": f"The untold reality of living in {country}... {country_flag}"
        },
        "filler1_image": {
            "prompt": f"A {parameter1.lower()} professional in {country}, sitting in a modern office with documents and a laptop, surrounded by books and charts. The setting emphasizes focus and dedication under soft artificial lighting.",
            "overlay": f"{parameter1}... 🚨\nDiscover how {parameter1.lower()} changes your perspective in {country}!"
        },
        "filler2_image": {
            "prompt": f"A busy {parameter2.lower()} scene in {country}, where two people are discussing their challenges at an outdoor cafe. The cafe features soft decor with city noise in the background, adding depth to the bustling yet intimate moment.",
            "overlay": f"{parameter2}... 🤯\nNavigate {parameter2.lower()} challenges while living in {country}!"
        },
        "filler3_image": {
            "prompt": f"A vibrant {parameter3.lower()} market in {country}, filled with local produce and smiling vendors. The warm afternoon sunlight highlights fresh vegetables, fruits, and handmade products displayed on rustic wooden stalls.",
            "overlay": f"{parameter3}... 🍜\nExperience {parameter3.lower()} like never before in {country}!"
        },
        "bait_image": {
            "prompt": f"A sleek showerhead with a glowing yellow filter cartridge installed in a minimalist bathroom. A person’s hand gently tilts the showerhead, emphasizing the design and functionality. Soft water droplets cascade from the head, reflecting a sense of luxury and cleanliness under soft, warm lighting.",
            "overlay": f"{parameter4}... 💧\nTransform your {parameter4.lower()} experience with clean, filtered water in {country}."
        },
        "cta_image": {
            "prompt": f"A boxed Afina showerhead sitting on a clean, minimalist countertop, with the tagline 'Transform Your Hair and Skin Today. Amazon.com an online platform with logo to buy' subtly overlaid. Bright lighting emphasizes the sleek design and packaging, with soft shadows and warm lighting creating an inviting and sophisticated aesthetic.",
            "overlay": "Upgrade your shower... 🛁\nSkip the hassle! I found the perfect showerhead on Amazon. Transform your skin & hair today."
        }
    }

def generate_image(prompt_data):
    """Generate an image using Fal-AI and add overlay text."""
    try:
        handler = fal_client.submit(
            "fal-ai/flux/schnell",
            arguments={
                "prompt": prompt_data["prompt"],
                "num_images": 1,
            },
        )
        request_id = handler.request_id
        time.sleep(10)

        for _ in range(20):
            result = fal_client.result("fal-ai/flux/schnell", request_id)
            if len(result.get("images", [])) > 0:
                image_url = result.get("images", [])[0]["url"]
                return {"url": image_url, "overlay": prompt_data["overlay"]}
            time.sleep(4)

        return {"url": "Image generation timed out.", "overlay": prompt_data["overlay"]}
    except Exception as e:
        print(f"Error generating image: {e}")
        return {"url": None, "overlay": prompt_data["overlay"]}

@app.route('/generate-slides', methods=['POST'])
def generate_slides():
    """Generate slides with text and refined image prompts."""

    try:
        base_prompt = request.json.get("base_prompts", """ 
        The afina showeerhead improving hair and skin health 
        overcoming water-related skin issues 
        finding sleek and modern bathroom products 
        the benefits of using filtered water 
        how to choose the right showerhead
        """)

        # slides = []
        # for i, base_prompt in enumerate(base_prompts):
        print(f"Generating slide for: {base_prompt}")
        cta_text = generate_cta_text(base_prompt)
        image_prompts = generate_image_prompt(base_prompt)

        slide = {
                "id": 1,
                "text": cta_text,
                "image_prompts": image_prompts,
                "images": {
                    key: generate_image(prompt)
                    for key, prompt in image_prompts.items()
                }
        }
        # slides.append(slide)

        print(f"Slides generated: {slide}")
        return jsonify([slide])

    except Exception as e:
        print(f"Error generating slides: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
