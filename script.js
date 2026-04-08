document.addEventListener('DOMContentLoaded', () => {
    // --- 파티클(폭죽) 시스템 ---
    const confettiCanvas = document.getElementById('confettiCanvas');
    const ctx = confettiCanvas.getContext('2d');
    let confettiParticles = [];
    let confettiAnimationId = null;

    function resizeCanvas() {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function fireConfetti(duration = 2000) {
        const colors = ['#f472b6', '#4ade80', '#fbbf24', '#38bdf8', '#a78bfa'];
        for (let i = 0; i < 100; i++) {
            confettiParticles.push({
                x: confettiCanvas.width / 2,
                y: confettiCanvas.height + 10,
                r: Math.random() * 6 + 4,
                dx: Math.random() * 10 - 5,
                dy: Math.random() * -15 - 10,
                color: colors[Math.floor(Math.random() * colors.length)],
                tilt: Math.random() * 10 - 10,
                tiltAngleInc: (Math.random() * 0.07) + 0.05,
                tiltAngle: 0
            });
        }
        
        if (!confettiAnimationId) renderConfetti();

        if (duration > 0) {
            setTimeout(() => {
                confettiParticles = []; // clear particles after duration to stop
            }, duration);
        }
    }

    function renderConfetti() {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        let active = 0;
        confettiParticles.forEach(p => {
            p.tiltAngle += p.tiltAngleInc;
            p.y += p.dy; p.x += p.dx; p.dy += 0.2; // gravity
            if (p.y < confettiCanvas.height + 20) {
                active++;
                ctx.beginPath();
                ctx.lineWidth = p.r;
                ctx.strokeStyle = p.color;
                ctx.moveTo(p.x + p.tilt + p.r, p.y);
                ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
                ctx.stroke();
            }
        });
        if (active > 0) {
            confettiAnimationId = requestAnimationFrame(renderConfetti);
        } else {
            ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
            cancelAnimationFrame(confettiAnimationId);
            confettiAnimationId = null;
        }
    }

    // --- Web Audio API 사운드 (파일 없이 소리 생성) ---
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTone(freq, type, duration, startTimeOffset) {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        const startTime = audioCtx.currentTime + startTimeOffset;
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        gainNode.gain.setValueAtTime(0.1, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
    }

    function playSuccessSound() {
        initAudio();
        // C4, E4, G4, C5 (팡파르 느낌)
        playTone(261.63, 'sine', 0.2, 0);
        playTone(329.63, 'sine', 0.2, 0.1);
        playTone(392.00, 'sine', 0.2, 0.2);
        playTone(523.25, 'sine', 0.4, 0.3);
    }

    function playBeep() {
        initAudio();
        playTone(880, 'sine', 0.1, 0); // 스캐너 삑!
    }

    function playError() {
        initAudio();
        playTone(150, 'sawtooth', 0.2, 0); // 오답 부저
    }


    // --- 전역 상태 및 스테이지 관리 ---
    const TOTAL_STAGES = 10;
    let currentStage = 0;
    
    const ui = {
        startScreen: document.getElementById('startScreen'),
        startBtn: document.getElementById('startGameBtn'),
        header: document.getElementById('progressHeader'),
        stageContainer: document.getElementById('stageContainer'),
        progressBar: document.getElementById('progressBar'),
        stageTitle: document.getElementById('stageTitle'),
        feedbackOverlay: document.getElementById('feedbackOverlay'),
        nextStageBtn: document.getElementById('nextStageBtn'),
    };

    ui.startBtn.addEventListener('click', () => {
        initAudio();
        ui.startScreen.classList.add('hidden');
        ui.header.classList.remove('hidden');
        ui.stageContainer.classList.remove('hidden');
        goToStage(1);
    });

    ui.nextStageBtn.addEventListener('click', () => {
        ui.feedbackOverlay.classList.add('hidden');
        goToStage(currentStage + 1);
    });

    const stageTitles = [
        "", "1단계: 마트 들어가기", "2단계: 사장님께 인사하기", "3단계: 쇼핑 도구 고르기",
        "4단계: 장보기 목록 확인하고 물건 담기", "5단계: 지갑 확인하기", "6단계: 계산하기",
        "7단계: 차례 양보하며 기다리기", "8단계: 장바구니에 담기", "9단계: 안녕히 계세요 인사하기", "10단계: 집으로 돌아가기"
    ];

    function goToStage(stageNum) {
        if (stageNum > TOTAL_STAGES) return;
        
        // 이전 스테이지 숨김
        const prevStage = currentStage;
        if (prevStage > 0) {
            document.getElementById('stage' + prevStage).classList.remove('active');
            setTimeout(() => {
                document.getElementById('stage' + prevStage).classList.add('hidden');
            }, 300);
        }

        currentStage = stageNum;
        ui.progressBar.style.width = `${(currentStage / TOTAL_STAGES) * 100}%`;
        ui.stageTitle.textContent = stageTitles[currentStage];

        const nextEl = document.getElementById('stage' + currentStage);
        nextEl.classList.remove('hidden');
        // 약간의 지연 후 active 클래스를 넣어 페이드인
        setTimeout(() => {
            nextEl.classList.add('active');
            initStageLogic(currentStage);
        }, 30);
    }

    function completeStage(msg = "참 잘했어요!", desc = "") {
        playSuccessSound();
        fireConfetti(1000);
        
        document.getElementById('feedbackMsg').textContent = msg;
        document.getElementById('feedbackDesc').textContent = desc || "다음 단계로 넘어갑니다.";
        ui.feedbackOverlay.classList.remove('hidden');
    }

    // --- 각 스테이지별 로직 ---
    
    let shoppigCartType = 'basket'; // or 'cart'
    let purchasedItems = [];

    function initStageLogic(stage) {
        if (stage === 1) {
            const btn = document.getElementById('st1-openBtn');
            btn.onclick = () => {
                document.querySelector('.door-frame').classList.add('open');
                setTimeout(() => completeStage("문이 열렸어요!", "무사히 마트에 들어왔습니다."), 1200);
            };
        }
        else if (stage === 2) {
            const btn = document.getElementById('st2-greetBtn');
            btn.onclick = () => completeStage("인사도 예쁘게 참 잘했어요!", "사장님이 기뻐하십니다.");
        }
        else if (stage === 3) {
            const options = document.querySelectorAll('.tool-option');
            options.forEach(opt => {
                opt.onclick = () => {
                    options.forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');
                    shoppigCartType = opt.dataset.tool;
                    
                    const toolName = shoppigCartType === 'cart' ? '쇼핑카트' : '장바구니';
                    document.getElementById('purchasedIcon').textContent = shoppigCartType === 'cart' ? '🛒' : '🧺';
                    
                    setTimeout(() => completeStage(`${toolName}를 골랐어요!`, "이제 물건을 담으러 가볼까요?"), 500);
                };
            });
        }
        else if (stage === 4) {
            const targetItems = ['ramen', 'snack', 'onion', 'greenonion'];
            let collected = 0;
            const items = document.querySelectorAll('.shelf-item');
            
            items.forEach(item => {
                item.onclick = () => {
                    if (item.classList.contains('taken')) return;

                    const id = item.dataset.id;
                    if (targetItems.includes(id)) {
                        // 정답 처리
                        item.classList.add('taken');
                        const emoji = item.querySelector('.emoji').textContent;
                        
                        // 리스트 줄긋기
                        const li = document.querySelector(`li[data-item="${id}"]`);
                        li.classList.remove('pending');
                        li.classList.add('done');
                        
                        // 내 바구니에 담기
                        const cartContents = document.getElementById('cartContents');
                        const span = document.createElement('span');
                        span.className = 'cart-item';
                        span.textContent = emoji;
                        cartContents.appendChild(span);
                        
                        purchasedItems.push({id, emoji});
                        collected++;
                        playBeep();

                        if (collected === 4) {
                            setTimeout(() => completeStage("멋져요!", "목록에 있는 물건 4개를 모두 담았어요."), 800);
                        }
                    } else {
                        // 오답 (decoy) 처리
                        playError();
                        item.classList.add('shake');
                        setTimeout(() => item.classList.remove('shake'), 400);
                    }
                };
            });
        }
        else if (stage === 5) {
            document.getElementById('st5-nextBtn').onclick = () => {
                completeStage("준비 완료!", "지갑을 잘 챙겨서 계산대로 향합니다.");
            };
        }
        else if (stage === 6) {
            const quizMode = document.getElementById('st6-quizMode');
            const chooseMode = document.getElementById('st6-chooseMode');
            const display = document.getElementById('calcDisplay');
            let currentVal = "";

            // 퀴즈 계산기 로직
            let evalStr = "";
            document.querySelectorAll('.calc-key').forEach(key => {
                key.onclick = () => {
                    const txt = key.textContent;
                    const id = key.id;

                    if (txt === 'C') { 
                        evalStr = ""; display.textContent = "0"; playBeep(); 
                    } else if (id === 'calcSubmit') {
                        let result = 0;
                        try { result = eval(evalStr); } catch(e) {};
                        if (result == 5200 || evalStr == "5200") {
                            playSuccessSound();
                            display.textContent = "5,200";
                            document.querySelector('.quiz-items').textContent = "정답입니다! 5,200원이에요 👏";
                            setTimeout(() => {
                                quizMode.classList.add('hidden');
                                chooseMode.classList.remove('hidden');
                            }, 1500);
                        } else {
                            playError();
                            display.classList.add('shake');
                            setTimeout(() => display.classList.remove('shake'), 400);
                        }
                    } else if (txt === '=') {
                        try {
                            const result = eval(evalStr);
                            if(result !== undefined) {
                                evalStr = String(result);
                                display.textContent = Number(result).toLocaleString();
                            }
                        } catch {
                            display.textContent = "Err";
                            evalStr = "";
                        }
                        playBeep();
                    } else {
                        if (evalStr.length < 20) {
                            evalStr += txt;
                            display.textContent = evalStr; // 수식이 화면에 바로 보이게
                            playBeep();
                        }
                    }
                };
            });

            document.getElementById('skipQuizBtn').onclick = () => {
                quizMode.classList.add('hidden');
                chooseMode.classList.remove('hidden');
            };

            const cashierBtn = document.getElementById('st6-cashierBtn');
            const kioskBtn = document.getElementById('st6-kioskBtn');
            
            const cashierMode = document.getElementById('st6-cashierMode');
            const kioskMode = document.getElementById('st6-kioskMode');

            // 점원 계산대
            cashierBtn.onclick = () => {
                chooseMode.classList.add('hidden');
                cashierMode.classList.remove('hidden');
                
                // 물건 보여주기
                const belt = document.getElementById('beltCashier');
                belt.innerHTML = purchasedItems.map(p => `<span style="font-size:2.5rem; margin-right:10px;">${p.emoji}</span>`).join('');

                const payCash = document.getElementById('payCashBtn');
                const payCard = document.getElementById('payCardBtn');
                const changeArea = document.getElementById('st6-changeArea');
                const takeChangeBtn = document.getElementById('st6-takeChangeBtn');

                payCash.onclick = () => {
                    payCash.classList.add('hidden');
                    payCard.classList.add('hidden');
                    document.getElementById('st6-changeText').textContent = "4,800원";
                    changeArea.classList.remove('hidden');
                    playSuccessSound();
                };

                takeChangeBtn.onclick = () => {
                    completeStage("계산 완료!", "거스름돈 4,800원을 무사히 받았습니다.");
                };

                payCard.onclick = () => {
                    payCash.classList.add('hidden'); payCard.classList.add('hidden');
                    playBeep();
                    setTimeout(() => {
                        completeStage("계산 완료!", "체크카드로 5,200원을 잘 결제했습니다.");
                    }, 500);
                };
            };

            // 무인 계산대
            kioskBtn.onclick = () => {
                chooseMode.classList.add('hidden');
                kioskMode.classList.remove('hidden');

                const scanner = document.getElementById('scannerZone');
                const kioskItems = document.getElementById('kioskItems');
                const payArea = document.getElementById('st6-kioskPayArea');
                
                let scanArray = [...purchasedItems];
                let amount = 0;

                scanner.onclick = () => {
                    if (scanArray.length === 0) return;
                    playBeep();
                    const item = scanArray.shift();
                    
                    const span = document.createElement('span');
                    span.textContent = item.emoji;
                    // 간단한 금액 증가 로직 (보기 좋게)
                    const tempPrices = {'ramen':2000, 'snack':1200, 'onion':1000, 'greenonion':1000};
                    amount += tempPrices[item.id] || 0;
                    document.getElementById('kioskAmount').textContent = `현재: ${amount.toLocaleString()}원`;

                    kioskItems.appendChild(span);

                    if (scanArray.length === 0) {
                        setTimeout(() => {
                            scanner.classList.add('hidden');
                            payArea.classList.remove('hidden');
                            playSuccessSound();
                        }, 500);
                    }
                };

                const payKCash = document.getElementById('payKioskCashBtn');
                const payKCard = document.getElementById('payKioskCardBtn');
                const changeKArea = document.getElementById('st6-kioskChangeArea');
                const takeKChangeBtn = document.getElementById('st6-kioskTakeChangeBtn');

                payKCash.onclick = () => {
                    payKCash.parentElement.classList.add('hidden');
                    document.getElementById('st6-kioskChangeText').textContent = "4,800원";
                    changeKArea.classList.remove('hidden');
                    playSuccessSound();
                };

                takeKChangeBtn.onclick = () => {
                    completeStage("키오스크 계산 완료!", "거스름돈을 무사히 챙겼어요.");
                };

                payKCard.onclick = () => {
                    payKCard.parentElement.classList.add('hidden');
                    // 카드 꽂는 화면 보여주기
                    const cardAction = document.getElementById('kioskCardAction');
                    const myCard = document.getElementById('kioskMyCard');
                    cardAction.classList.remove('hidden');
                    
                    myCard.onclick = () => {
                        myCard.classList.remove('pulse');
                        myCard.classList.add('insert-anim');
                        setTimeout(() => {
                            playBeep();
                            setTimeout(() => {
                                completeStage("키오스크 계산 완료!", "카드로 바코드 결제를 성공했어요.");
                            }, 500);
                        }, 800);
                    };
                };
            };
        }
        else if (stage === 7) {
            let qPos = 2; // 내 차례까지 남은 사람 수
            const btn = document.getElementById('st7-waitBtn');
            const desc = document.getElementById('st7-desc');
            const npc1 = document.getElementById('q-npc1');
            const npc2 = document.getElementById('q-npc2');

            btn.onclick = () => {
                if (qPos === 2) {
                    npc1.classList.add('leaving');
                    setTimeout(() => { npc1.style.display = 'none'; }, 500);
                    desc.textContent = "첫 번째 손님이 지나갔어요. 한 명만 더 기다려요!";
                    qPos--;
                } else if (qPos === 1) {
                    npc2.classList.add('leaving');
                    setTimeout(() => { npc2.style.display = 'none'; }, 500);
                    desc.textContent = "드디어 내 차례입니다!";
                    btn.classList.add('hidden');
                    qPos--;
                    setTimeout(() => completeStage("차례 대기 성공!", "인내심 있게 잘 기다렸습니다."), 800);
                }
            };
        }
        else if (stage === 8) {
            const container = document.getElementById('paidItemsContainer');
            const ecoBag = document.querySelector('.eco-bag');
            container.innerHTML = '';
            
            purchasedItems.forEach(item => {
                const el = document.createElement('div');
                el.className = 'pile-item';
                el.textContent = item.emoji;
                container.appendChild(el);

                el.onclick = () => {
                    el.style.display = 'none';
                    const packed = document.createElement('div');
                    packed.className = 'packed-item';
                    packed.textContent = item.emoji;
                    // 랜덤 위치
                    packed.style.top = Math.max(0, Math.random() * -30) + 'px';
                    packed.style.left = (Math.random() * 60 - 30) + 'px';
                    ecoBag.appendChild(packed);
                    playBeep();

                    // 다 담았는지 확인
                    if (container.querySelectorAll('.pile-item[style="display: none;"]').length === purchasedItems.length) {
                        setTimeout(() => completeStage("가방싸기 끝!", "장바구니에 환경을 지키며 물건을 담았어요."), 800);
                    }
                };
            });
        }
        else if (stage === 9) {
            document.getElementById('st9-byeBtn').onclick = () => {
                completeStage("정말 멋져요!", "끝까지 인사를 하는 예의 바른 모습입니다.");
            };
        }
        else if (stage === 10) {
            document.getElementById('st10-exitBtn').onclick = () => {
                document.querySelector('.back-view .door-frame').classList.add('open');
                playSuccessSound();
                setTimeout(() => {
                    // 최종 엔딩 모달
                    fireConfetti(0); // 무한 폭죽
                    ui.feedbackOverlay.classList.remove('hidden');
                    document.getElementById('feedbackIcon').textContent = "🏆";
                    document.getElementById('feedbackMsg').textContent = "장보기 대작전 대성공!";
                    document.getElementById('feedbackDesc').textContent = "혼자서도 마트에서 물건을 사고 계산할 수 있게 되었어요!\n정말 자랑스럽습니다.";
                    ui.nextStageBtn.textContent = "다시하기 🔄";
                    ui.nextStageBtn.onclick = () => location.reload();
                }, 1200);
            };
        }
    }
});
