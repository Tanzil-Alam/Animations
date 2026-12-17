# Animations
Code Tree is an interactive 3D generative art experience built with Three.js and custom GLSL shaders. It begins as a glowing wireframe skeleton growing organically from code, smoothly transforms into a textured wooden cherry blossom tree, blooms with thousands of soft pink flowers, and finishes with drifting petals settling gently onto a sunlit white canvas.

# Features

1. Procedural recursive branching algorithm that generates a unique, organic 3D tree structure from code.

2. Multi-stage timeline animation transitioning smoothly from digital green wireframe growth to solid bark to full blossom.

3. Custom GLSL shaders for progressive branch drawing, wireframe overlays, blossom opening, and ground petal accumulation.

4. Canvas-generated bark, five-petal sakura blossom, and falling petal textures with zero external image dependencies.

5. 1,400 instanced falling cherry blossom petals with wind sway, tumbling rotation, and ground settling physics.

6. 2,600 scattered ground petals that gradually accumulate beneath the canopy as the animation progresses.

7. Soft PCF shadow mapping cast by the trunk, branches, and low-poly rocks onto a clean white ground plane.

8. Full interactive OrbitControls allowing users to zoom, pan, and inspect the tree from any 360-degree angle.

9. Keyboard shortcuts to control playback: press Space to pause/resume and R to reset the animation and camera.

10. Single-file HTML/JavaScript architecture using ES modules and import maps for instant portability and zero build steps.

# Setup

Download the project Clone the repository or download the project folder as a ZIP file and extract it:

git clone https://github.com/your-username/blossom-code-tree.git
cd blossom-code-tree

Run locally Because the project uses ES modules (importmap), open it with a local server (such as VS Code Live Server) or run:

npx serve .

Then open the displayed localhost URL in your browser.

Update the project To pull the latest updates from GitHub:

git pull origin main

To customize the tree (colors, petal count, growth speed, or camera angles), edit index.html directly and refresh your browser.

# My Idea

My idea was to visualize the bridge between code and nature. Instead of simply rendering a static 3D tree, I wanted the viewer to watch raw mathematical lines and green wireframes physically grow and evolve into something warm, organic, and alive—ending with a calm, gallery-like sakura tree floating on a clean white background.

# AI Usage

I used AI as a collaborative coding and visual-tuning assistant throughout this project. Specifically, it helped me balance lighting and bloom exposure so the blossoms stay consistent from every camera angle, adapt the green wireframe contrast so it remains clearly visible on a white background, remove harsh post-processing glow in favor of natural pink tones, add soft shadows for depth. Its under 20%. There is no AI Coding, You can see in code.
# Struggles

The hardest part was getting the brightness and color balance right across both dark and white backgrounds. Originally, the additive blending and UnrealBloomPass caused the pink canopy to blow out into a blinding white haze from certain angles. Switching to a white background introduced the opposite problem: the bright green wireframe became nearly invisible, and the blossoms needed careful shader and alpha tuning to stay crisp and natural without lighting artifacts.

# Demo

View Live Demo

Here is the link, -  https://tanzil-alam.github.io/Animations/

# Image

<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/4b85c5be-8d60-4474-bcb9-922e24812d85" />


# Thank you

Thank you so much for taking the time to review Code Tree! I hope you enjoyed watching the code come to life and bloom. Have a wonderful day, and goodbye! 🌸
