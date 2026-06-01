// ── DYNAMISCHE TURN CREDENTIALS HOLEN ──────────────────────────────────
async function fetchIceServers() {
    try {
        // Holt die zeitlich begrenzten Zugangsdaten vom Node.js-Backend über Nginx
        const response = await fetch('https://nicohartmann.dev/api/get-ice-credentials');
        const data = await response.json();

        return [{
                urls: 'stun:nicohartmann.dev:3478'
            },
            {
                urls: 'turn:nicohartmann.dev:3478',
                username: data.username,
                credential: data.credential
            }
        ];
    } catch (error) {
        console.error("Fehler beim Laden der TURN-Zugangsdaten, Fallback auf STUN:", error);
        // Fallback: Wenn das Node-Backend offline ist, wird zumindest STUN versucht
        return [{
            urls: 'stun:nicohartmann.dev:3478'
        }];
    }
}

// Hilfsfunktion zur Erstellung der Peer-Konfiguration
function createPeerConfig(iceServers) {
    return {
        host: 'nicohartmann.dev',
        port: 443,
        path: '/litequiz', // Nutzt denselben Proxy-Pfad wie in deiner Nginx-Config definiert
        secure: true,
        debug: 1,
        config: {
            iceServers: iceServers
        }
    };
}

function pokerApp() {
    return {
        // State
        joined: false,
        isHost: false,
        roomId: '',
        userName: '',
        joinId: '',
        isJoining: false,
        showInvite: false,

        peer: null,
        hostConn: null,
        conns: [],

        players: [],
        sizes: ['0', '0.5', '1', '2', '3', '5', '8', '13', '20', '40', '100', '?', '☕'],
        myVote: null,
        revealed: false,
        average: null,

        init() {
            const urlParams = new URLSearchParams(window.location.search);
            const roomFromUrl = urlParams.get('room');
            if (roomFromUrl) {
                this.joinId = roomFromUrl.toUpperCase();
                this.isJoining = true;
            }
        },

        async createRoom() {
            if (!this.userName) return;
            this.isHost = true;
            this.roomId = Math.random().toString(36).substring(2, 7).toUpperCase();
            this.players = [{
                id: '__host__',
                name: this.userName,
                voted: false,
                vote: null
            }];

            const iceServers = await fetchIceServers();
            const peerConfig = createPeerConfig(iceServers);

            this.peer = new Peer(this.roomId, peerConfig);

            this.peer.on('open', (id) => {
                this.joined = true;
                this.$nextTick(() => this.generateQR());
            });

            this.peer.on('connection', (conn) => {
                this.handleHostIncomingConnection(conn);
            });

            this.peer.on('error', (err) => {
                // Retry with a new ID if the current one is taken
                if (err.type === 'unavailable-id') {
                    this.peer.destroy();
                    this.createRoom();
                    return;
                }
                alert('Error: ' + err.type);
            });
        },

        async joinRoom() {
            if (!this.joinId || !this.userName) return;
            this.isHost = false;
            this.roomId = this.joinId.toUpperCase().trim();

            const iceServers = await fetchIceServers();
            const peerConfig = createPeerConfig(iceServers);

            this.peer = new Peer(undefined, peerConfig);

            this.peer.on('open', () => {
                this.hostConn = this.peer.connect(this.roomId, {
                    reliable: true
                });

                // Abort if the host doesn't respond in time
                const timeout = setTimeout(() => {
                    alert('No response from room. Please check the code.');
                }, 8000);

                this.hostConn.on('open', () => {
                    clearTimeout(timeout);
                    this.hostConn.send({
                        type: 'join',
                        name: this.userName
                    });
                    this.joined = true;
                    this.$nextTick(() => this.generateQR());
                });

                this.hostConn.on('data', (data) => {
                    this.handleParticipantIncomingData(data);
                });

                this.hostConn.on('close', () => {
                    alert('Connection to host lost.');
                    this.leaveRoom();
                });
            });

            this.peer.on('error', (err) => {
                alert('Connection error: ' + err.type);
            });
        },

        // ── Host logic ───────────────────────────────────────────────────────
        handleHostIncomingConnection(conn) {
            conn.on('data', (data) => {
                if (data.type === 'join') {
                    // Ignore duplicate connections from the same peer
                    if (this.players.find(p => p.id === conn.peer)) return;
                    this.players.push({
                        id: conn.peer,
                        name: data.name,
                        voted: false,
                        vote: null
                    });
                    this.conns.push(conn);
                    this.broadcastState();
                }
                if (data.type === 'vote') {
                    const p = this.players.find(x => x.id === conn.peer);
                    if (p) {
                        p.voted = true;
                        p.vote = data.vote;
                        this.broadcastState();
                    }
                }
            });
            conn.on('close', () => {
                // Clean up player and connection on disconnect
                this.players = this.players.filter(p => p.id !== conn.peer);
                this.conns = this.conns.filter(c => c.peer !== conn.peer);
                this.broadcastState();
            });
        },

        revealVotes() {
            this.revealed = true;
            this.calculateAverage();
            this.broadcastState();
        },

        resetGame() {
            this.revealed = false;
            this.myVote = null;
            this.average = null;
            this.players.forEach(p => {
                p.voted = false;
                p.vote = null;
            });
            this.broadcastState();
            this.broadcast({
                type: 'reset_client'
            });
        },

        kickPlayer(id) {
            const conn = this.conns.find(c => c.peer === id);
            if (conn) conn.close();
        },

        calculateAverage() {
            // Only count numeric votes, ignore '?' and '☕'
            const valid = this.players
                .map(p => p.vote)
                .filter(v => v !== null && v !== '?' && v !== '☕')
                .map(v => parseFloat(v));
            if (!valid.length) {
                this.average = 'N/A';
                return;
            }
            this.average = (valid.reduce((a, b) => a + b, 0) / valid.length)
                .toFixed(1).replace('.0', '');
        },

        broadcastState() {
            // Hide actual votes from clients until revealed
            const list = this.players.map(p => ({
                id: p.id,
                name: p.name,
                voted: p.voted,
                vote: this.revealed ? p.vote : null
            }));
            this.broadcast({
                type: 'state',
                players: list,
                revealed: this.revealed,
                average: this.average
            });
        },

        // ── Participant logic ────────────────────────────────────────────────
        handleParticipantIncomingData(data) {
            if (data.type === 'state') {
                this.players = data.players;
                this.revealed = data.revealed;
                this.average = data.average;
            }
            if (data.type === 'reset_client') {
                this.myVote = null;
            }
        },

        castVote(size) {
            if (this.revealed) return;
            this.myVote = size;
            if (this.isHost) {
                // Host updates state directly without going through the network
                const p = this.players.find(x => x.id === '__host__');
                if (p) {
                    p.voted = true;
                    p.vote = size;
                    this.broadcastState();
                }
            } else {
                this.hostConn.send({
                    type: 'vote',
                    vote: size
                });
            }
        },

        // ── Utilities ────────────────────────────────────────────────────────
        broadcast(msg) {
            this.conns.forEach(c => {
                if (c.open) c.send(msg);
            });
        },

        getInviteUrl() {
            return `${window.location.origin}${window.location.pathname}?room=${this.roomId}`;
        },

        generateQR() {
            const el = document.getElementById('qrcode');
            if (!el) return;
            el.innerHTML = '';
            new QRCode(el, {
                text: this.getInviteUrl(),
                width: 140,
                height: 140
            });
        },

        copyLink() {
            navigator.clipboard.writeText(this.getInviteUrl());
            alert('Link copied!');
        },

        leaveRoom() {
            if (this.peer) this.peer.destroy();
            window.location.href = window.location.pathname;
        }
    }
}