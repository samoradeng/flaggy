/**
 * Dare Friends System
 * - Allows players to challenge friends to beat their daily score
 * - Supports QR codes for in-person sharing
 * - Shows comparison screen after friend plays
 */

class DareFriends {
    constructor() {
        this.qrCode = null;
        this.challengeData = null;
        this.init();
    }

    init() {
        // Check if we arrived via a dare link
        this.checkForDareChallenge();

        // Set up event listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Dare Friends button on daily results
        const dareFriendsBtn = document.getElementById('dare-friends-btn');
        if (dareFriendsBtn) {
            dareFriendsBtn.addEventListener('click', () => this.showDareModal());
        }

        // Dare modal buttons
        const dareShareBtn = document.getElementById('dare-share-btn');
        if (dareShareBtn) {
            dareShareBtn.addEventListener('click', () => this.shareDareLink());
        }

        const dareQRBtn = document.getElementById('dare-qr-btn');
        if (dareQRBtn) {
            dareQRBtn.addEventListener('click', () => this.showDareQRCode());
        }

        // Multiplayer invite buttons
        const inviteContactsBtn = document.getElementById('invite-contacts-btn');
        if (inviteContactsBtn) {
            inviteContactsBtn.addEventListener('click', () => this.shareGameLink());
        }

        const inviteLinkBtn = document.getElementById('invite-link-btn');
        if (inviteLinkBtn) {
            inviteLinkBtn.addEventListener('click', () => this.shareGameLink());
        }

        const inviteQRBtn = document.getElementById('invite-qr-btn');
        if (inviteQRBtn) {
            inviteQRBtn.addEventListener('click', () => this.showGameQRCode());
        }

        // Challenge back button
        const challengeBackBtn = document.getElementById('challenge-back-btn');
        if (challengeBackBtn) {
            challengeBackBtn.addEventListener('click', () => {
                this.closeComparisonModal();
                this.showDareModal();
            });
        }

        // Close comparison button
        const closeComparisonBtn = document.getElementById('close-comparison-btn');
        if (closeComparisonBtn) {
            closeComparisonBtn.addEventListener('click', () => this.closeComparisonModal());
        }
    }

    // Get today's result for the dare
    getDailyResult() {
        if (window.dailyChallenge) {
            return window.dailyChallenge.getTodayResult();
        }
        return null;
    }

    // Show the dare friends modal
    showDareModal() {
        const result = this.getDailyResult();
        if (!result) {
            showToast('Complete the daily challenge first!');
            return;
        }

        // Update score preview
        document.getElementById('dare-your-score').textContent = `${result.score}/5`;
        document.getElementById('dare-your-time').textContent = `⚡ ${(result.timeMs / 1000).toFixed(2)}s`;

        // Show modal
        document.getElementById('dare-modal').style.display = 'flex';
    }

    closeDareModal() {
        document.getElementById('dare-modal').style.display = 'none';
    }

    // Generate dare link with score data
    generateDareLink() {
        const result = this.getDailyResult();
        if (!result) return null;

        const playerName = localStorage.getItem('playerName') || 'A friend';
        const dareData = {
            name: playerName,
            score: result.score,
            time: result.timeMs,
            day: window.dailyChallenge?.getDayNumber() || 0
        };

        // Encode dare data in URL
        const encoded = btoa(JSON.stringify(dareData));
        return `https://flagtriv.com/?dare=${encoded}`;
    }

    // Share dare link via native share or clipboard
    async shareDareLink() {
        const result = this.getDailyResult();
        if (!result) return;

        const link = this.generateDareLink();
        const playerName = localStorage.getItem('playerName') || 'I';
        const shareText = `${playerName} got ${result.score}/5 in ${(result.timeMs / 1000).toFixed(2)}s on Flagtriv Daily! Think you can beat it? 🏁\n\n${link}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Flagtriv Challenge',
                    text: shareText
                });
                this.closeDareModal();
                showToast('Challenge sent!');
            } catch (e) {
                // User cancelled or error
                this.copyToClipboard(shareText);
            }
        } else {
            this.copyToClipboard(shareText);
        }
    }

    copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('📋 Challenge link copied!');
                this.closeDareModal();
            });
        }
    }

    // Show QR code for dare
    showDareQRCode() {
        const link = this.generateDareLink();
        if (!link) return;

        this.closeDareModal();
        this.showQRModal(link, 'daily');
    }

    // Show QR code for multiplayer game
    showGameQRCode() {
        const linkInput = document.getElementById('lobby-challenge-link');
        if (linkInput && linkInput.value) {
            this.showQRModal(linkInput.value, 'multiplayer');
        }
    }

    // Share multiplayer game link
    async shareGameLink() {
        const linkInput = document.getElementById('lobby-challenge-link');
        if (!linkInput || !linkInput.value) return;

        const link = linkInput.value;
        const shareText = `Join my Flagtriv game! 🏁\n\n${link}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Join Flagtriv Game',
                    text: shareText
                });
            } catch (e) {
                // User cancelled
            }
        } else {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(link).then(() => {
                    showToast('📋 Game link copied!');
                });
            }
        }
    }

    // Generic QR modal
    showQRModal(url, type = 'daily') {
        const container = document.getElementById('qr-code-container');
        container.innerHTML = '';

        // Generate QR code
        if (typeof QRCode !== 'undefined') {
            this.qrCode = new QRCode(container, {
                text: url,
                width: 200,
                height: 200,
                colorDark: '#1f2937',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
        } else {
            container.innerHTML = '<p>QR Code library not loaded</p>';
        }

        document.getElementById('qr-modal').style.display = 'flex';
    }

    closeQRModal() {
        document.getElementById('qr-modal').style.display = 'none';
    }

    // Check URL for dare challenge
    checkForDareChallenge() {
        const urlParams = new URLSearchParams(window.location.search);
        const dareParam = urlParams.get('dare');

        if (dareParam) {
            try {
                const dareData = JSON.parse(atob(dareParam));
                this.challengeData = dareData;

                // Store for after they play
                sessionStorage.setItem('pendingDare', JSON.stringify(dareData));

                // Show score to beat banner
                this.showScoreToBeatBanner(dareData);

                // Clean URL
                window.history.replaceState({}, '', window.location.pathname);
            } catch (e) {
                console.error('Invalid dare data:', e);
            }
        } else {
            // Check for pending dare from session
            const pending = sessionStorage.getItem('pendingDare');
            if (pending) {
                this.challengeData = JSON.parse(pending);
            }
        }
    }

    // Show the "Score to beat" banner
    showScoreToBeatBanner(dareData) {
        const banner = document.getElementById('score-to-beat-banner');
        if (!banner) return;

        document.getElementById('challenger-name').textContent = dareData.name;
        document.getElementById('score-to-beat-value').textContent = `${dareData.score}/5`;
        document.getElementById('score-to-beat-time').textContent = `⚡ ${(dareData.time / 1000).toFixed(2)}s`;

        banner.style.display = 'flex';

        // Add body padding to account for banner
        document.body.style.paddingTop = '80px';
    }

    hideScoreToBeatBanner() {
        const banner = document.getElementById('score-to-beat-banner');
        if (banner) {
            banner.style.display = 'none';
            document.body.style.paddingTop = '';
        }
    }

    // Called after daily challenge is complete - shows comparison if there was a dare
    showChallengeComparison(myResult) {
        const dareData = this.challengeData || JSON.parse(sessionStorage.getItem('pendingDare') || 'null');

        if (!dareData) return false;

        // Clear pending dare
        sessionStorage.removeItem('pendingDare');
        this.challengeData = null;
        this.hideScoreToBeatBanner();

        // Determine winner
        const myScore = myResult.score;
        const myTime = myResult.timeMs;
        const theirScore = dareData.score;
        const theirTime = dareData.time;

        let iWon = false;
        let heading = '';

        if (myScore > theirScore) {
            iWon = true;
            heading = '🏆 You Won!';
        } else if (myScore < theirScore) {
            iWon = false;
            heading = '😅 They Won!';
        } else {
            // Same score, compare time
            if (myTime < theirTime) {
                iWon = true;
                heading = '🏆 You Won! (Faster!)';
            } else if (myTime > theirTime) {
                iWon = false;
                heading = '😅 They Won! (Faster!)';
            } else {
                heading = '🤝 It\'s a Tie!';
            }
        }

        // Update comparison UI
        document.getElementById('comparison-heading').textContent = heading;
        document.getElementById('your-comparison-score').textContent = `${myScore}/5`;
        document.getElementById('your-comparison-time').textContent = `⚡ ${(myTime / 1000).toFixed(2)}s`;
        document.getElementById('challenger-comparison-name').textContent = dareData.name;
        document.getElementById('their-comparison-score').textContent = `${theirScore}/5`;
        document.getElementById('their-comparison-time').textContent = `⚡ ${(theirTime / 1000).toFixed(2)}s`;

        // Update card styling
        const yourCard = document.querySelector('.comparison-card.you');
        const theirCard = document.querySelector('.comparison-card.them');

        if (iWon) {
            yourCard.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            yourCard.style.color = 'white';
            theirCard.style.background = '#f3f4f6';
            theirCard.style.color = '#1f2937';
        } else {
            theirCard.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            theirCard.style.color = 'white';
            yourCard.style.background = '#f3f4f6';
            yourCard.style.color = '#1f2937';
        }

        // Show modal
        document.getElementById('challenge-comparison').style.display = 'flex';
        return true;
    }

    closeComparisonModal() {
        document.getElementById('challenge-comparison').style.display = 'none';
    }
}

// Global functions for onclick handlers
function closeDareModal() {
    window.dareFriends?.closeDareModal();
}

function closeQRModal() {
    window.dareFriends?.closeQRModal();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.dareFriends = new DareFriends();
});
