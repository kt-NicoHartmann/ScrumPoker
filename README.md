# ScrumPoker
A collaborative estimation tool designed to evaluate the complexity of user stories in agile development processes transparently and efficiently.

[Live Demo](https://nicohartmann.dev/scrum_poker_en.html)
<img src="project_scrum_en.webp" alt="ScrumPoker Estimation Tool" width="600">

## What is ScrumPoker?
ScrumPoker is a browser-based collaborative estimation tool for agile teams. Participants join digital rooms in real-time and cast their estimates covertly using T-Shirt Sizes, preventing mutual influence through anchoring effects.

Once all participants have voted, the cards are revealed simultaneously, enabling an objective discussion about differing assessments and promoting team consensus.

> This project is used specifically in teaching contexts to introduce students to the principles of agile software development and the importance of team communication.

## What is ScrumPoker?
By using ScrumPoker in the classroom, students not only learn the theory behind story points and relative estimations, they also directly experience the dynamics of an agile planning meeting. The technical implementation additionally provides an ideal foundation for analyzing web technologies and real-time data transmission in an educational context.

## Features
- **Room-based Sessions**: Create or join digital estimation rooms with a unique room code.
- **Real-Time Voting**: All participants cast their estimates simultaneously in real-time.
- **Fibonacci Sequence**: Estimates follow the T-Shirt size scale to reflect relative complexity naturally.
- **Hidden Voting**: Cards remain hidden until all participants have voted, preventing anchoring.
- **Simultaneous Reveal**: All cards are revealed at once, enabling objective and unbiased discussion.
- **Team Consensus**: Encourages structured conversation around differing estimates to reach alignment.

## Tech Stack
- **HTML5**: For the page structure and room-based UI layout.
- **CSS3**: For styling, card animations, and responsive design.
- **JavaScript**: For real-time logic, voting mechanics, and room management.
- **WebRTC**: For live synchronization between all participants.

## Getting Started
To run this project locally, follow these simple steps:

**1. Clone the Repository**
```bash
git clone https://github.com/kt-NicoHartmann/ScrumPoker.git
```

**2. Open the Project**
Navigate into the project directory and open the HTML file in your preferred web browser.
```bash
cd ScrumPoker/scrum_poker_en/
# On macOS/Linux:
open scrum_poker_en.html
# On Windows:
start scrum_poker_en.html
```

Alternatively, use the **Live Server** extension in VS Code to host it locally.


⚠️ Important Note on WebRTC Configuration:
> The project is pre-configured to use custom STUN and TURN servers hosted at nicohartmann.dev. Because these servers are locked to specific domains/credentials for security, they will not work out-of-the-box in your local cloning environment. If you want to test the peer-to-peer features locally across different networks, you will need to replace the WebRTC configuration with your own STUN/TURN server credentials or use public defaults (like Google's public STUN servers) in the source code.

## Credits & Licenses

This project includes third-party open-source software bundled within the repository:

- [PeerJS](https://github.com/peers/peerjs) – MIT License
- [QRCode.js](https://github.com/davidshimjs/qrcodejs) – MIT License
- [Alpine.js](https://github.com/alpinejs/alpine) – MIT License
