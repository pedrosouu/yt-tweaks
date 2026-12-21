ytTweaks.tweaks.push(function (settings) {
	let mainPlayer, player, video;
	const normalSpeed = settings.videoSpeed ? settings.vsSpeed ?? 1.5 : 1;

	function getPlayerAndVideo() {
		if (!player?.clientWidth || !video?.clientWidth) {
			for (const el of document.querySelectorAll('video')) {
				if (el.clientWidth) {
					video = el;
					player = el.parentElement.parentElement;
					break;
				}
			}
		}
	}

	const showFeedback = function () {
		let osd, timeoutId;

		return function (strg, icon, timeoutTime) {
			if (!osd) {
				osd = document.createElement('div');
				osd.id = 'yttw-feedback';
				osd.style = `
				pointer-events: none;
				color: rgb(255, 255, 255);
				font-size: 155%;
				position: absolute;
				display: flex;
				box-sizing: border-box;
				align-items: center;
				gap: 6px;
				height: 40px;
				top: 10%;
				left: 50%;
				transform: translateX(-50%);
				opacity: 0;
				z-index: 999;
				background: rgba(0, 0, 0, 0.7);
				border-radius: 20px;
				padding: 10px 16px;
				transition: opacity 0.1s cubic-bezier(0, 0, .2, 1);
				`;
			}

			osd.textContent = strg;
			if (icon) osd.insertAdjacentHTML('afterbegin', icon);
			if (osd.parentElement != player) {
				player.appendChild(osd);
				osd.clientWidth;
			}

			osd.style.opacity = 1;

			clearTimeout(timeoutId);
			timeoutId = setTimeout(function () {
				osd.style.opacity = 0;
			}, timeoutTime || 1000);
		};
	}();

	function formatSecToDDHHMMSS(time) {
		let days, hours, min, sec;

		days = Math.floor(time / 86400);
		hours = Math.floor((time - days * 86400) / 3600);
		min = Math.floor((time - days * 86400 - hours * 3600) / 60);
		sec = Math.floor(time - days * 86400 - hours * 3600 - min * 60);

		return days ? days + (hours < 10 ? ':0' + hours : ':' + hours) + (min < 10 ? ':0' + min : ':' + min) + (sec < 10 ? ':0' + sec : ':' + sec) : hours ? hours + (min < 10 ? ':0' + min : ':' + min) + (sec < 10 ? ':0' + sec : ':' + sec) : min + (sec < 10 ? ':0' + sec : ':' + sec);
	}

	const videoZoom = function() {
	    let mousedownX, mousedownY, dragged;

	    function drag(e) {
	        if (e.buttons == 1) {
	            dragged = true;
	            video.style['transition-duration'] = '0s';

	            const translate = videoZoom.getTranslate();
	            translate.x += e.x - mousedownX;
	            translate.y += e.y - mousedownY;
	            videoZoom.correctPosition(videoZoom.getScale(), translate);

	            mousedownX = e.x;
	            mousedownY = e.y;

	            video.style.translate = `${(translate.x / video.clientWidth) * 100}% ${(translate.y / video.clientHeight) * 100}%`;
	        }
	    }

	    function toggleDragMode(boolean) {
	        video.dragMode = boolean;
	        method = boolean ? 'addEventListener' : 'removeEventListener';

	        video[method]('pointermove', drag);
	        video[method]('pointerdown', lmbPressed);
	        document[method]('click', dragStopped, true);
	    }

	    function lmbPressed(e) {
	        if (e.button == 0) {
	            video.setPointerCapture(e.pointerId);
	            mousedownX = e.x;
	            mousedownY = e.y;
	        }
	    }

	    function dragStopped(e) {
	        if (dragged) {
	            dragged = false;

	            video.style['transition-duration'] = '0.3s';

	            e.preventDefault(e);
	            e.stopImmediatePropagation();
	        }
	    }

	    return {
	        set(scale, origin) {
	            const width = video.clientWidth * videoZoom.getScale();
	            const height = video.clientHeight * videoZoom.getScale();

	            const originRelativeX = origin.x / width;
	            const originRelativeY = origin.y / height;

	            const translate = videoZoom.getTranslate();
	            translate.x = +(translate.x - originRelativeX * (video.clientWidth * scale - width)).toFixed(4);
	            translate.y = +(translate.y - originRelativeY * (video.clientHeight * scale - height)).toFixed(4);
	            videoZoom.correctPosition(scale, translate);

	            video.style.rotate = '';
	            video.style['transition-duration'] = '0.3s';
	            video.style['transition-property'] = 'translate, scale';
	            video.style.transformOrigin = '0 0';
	            video.style.translate = `${(translate.x / video.clientWidth) * 100}% ${(translate.y / video.clientHeight) * 100}%`;
	            video.style.scale = scale;

	            if (scale == 1) toggleDragMode(false);
	            else if (!video.dragMode) toggleDragMode(true);
	        },
	        correctPosition(scale, translate) {
	            if (translate.x > 0) {
	                translate.x = 0;
	            }
	            if (translate.y > 0) {
	                translate.y = 0;
	            }
	            if (translate.x + video.clientWidth * scale < video.clientWidth) {
	                translate.x += +(video.clientWidth - (translate.x + video.clientWidth * scale)).toFixed(4);
	            }
	            if (translate.y + video.clientHeight * scale < video.clientHeight) {
	                translate.y += +(video.clientHeight - (translate.y + video.clientHeight * scale)).toFixed(4);
	            }
	        },
	        getTranslate() {
	            const translate = video.style.translate.match(/\-?\d*\.?\d+/g) || [0, 0];
	            return {
	                x: (+translate[0] / 100) * video.clientWidth,
	                y: ((+translate[1] || 0) / 100) * video.clientHeight,
	            };
	        },
	        getScale() {
	            return +video.style.scale || 1;
	        },
	        getPosition() {
	            const rect = player.getBoundingClientRect();
	            const ogX = rect.x + (player.clientWidth - video.clientWidth) / 2;
	            const ogY = rect.y + (player.clientHeight - video.clientHeight) / 2;
	            const translate = videoZoom.getTranslate();

	            return {
	                x: ogX + translate.x,
	                y: ogY + translate.y,
	            };
	        },
	    };
	}();

	function overwriteStorageSetItem() {
	    overwriteStorageSetItem = ytTweaks.noop;

	    const store = Storage.prototype.setItem;

	    Storage.prototype.setItem = function() {
	        ytTweaks.videoQuality?.handleManuallySetQuality(arguments);
	        ytTweaks.videoSpeed?.handleManuallySetSpeed(arguments);

	        store.apply(this, arguments);
	    };
	}

	const addPlayerControl = function() {
	    let visibleControls, hiddenControls, hasRun;

	    return function(button, icon, hidden) {
	        if (!hasRun) {
	            visibleControls = document.createDocumentFragment();
	            hiddenControls = document.createDocumentFragment();
	            document.addEventListener('loadstart', addControls, true);
	            hasRun = true;
	        }

	        button.classList.add('ytp-button');
			button.insertAdjacentHTML('afterbegin', icon);
	        (hidden ? hiddenControls : visibleControls).append(button);
	    };

	    function addControls() {
	        if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
	            document.removeEventListener('loadstart', addControls, true);

	            const rcontrols = mainPlayer.querySelector('.ytp-right-controls');
	            if (hiddenControls.children.length) addRevealButton();
	            rcontrols.prepend(visibleControls);

	            hasRun = false;
	        }
	    }

	    function addRevealButton() {
			ytTweaks.sheet.textContent += `
			#yttw-overflow-menu {
			  display: flex;
			  flex-wrap: wrap;
			  position: absolute;
			  padding: 0 4px;
			  visibility: hidden;
			  opacity: 0;
			  background: rgba(0, 0, 0, 0.6);
			  border-radius: 28px;
			  transition: opacity 0.1s cubic-bezier(0, 0, .2, 1), visibility 0.1s;
			}

			#movie_player.ytp-xsmall-width-mode #yttw-overflow-menu > button {
			  height: 32px;
			}

			#yttw-overflow-menu > button {
			  height: 40px;
			}
			`;

	        const button = document.createElement('button');
	        button.classList.add('ytp-button');
	        button.insertAdjacentHTML('afterbegin', '<svg xmlns="http://www.w3.org/2000/svg" fill="none" height="24" viewBox="0 0 24 24" width="24"><g filter="url(#filter0_d_3104_799356)"><path d="M5.29 15.20C4.92 14.84 4.90 14.26 5.22 13.86L5.29 13.79L11.99 7.08L18.70 13.79C19.09 14.18 19.09 14.81 18.70 15.20C18.31 15.59 17.68 15.59 17.29 15.20L11.99 9.91L6.70 15.20L6.63 15.27C6.23 15.59 5.65 15.57 5.29 15.20Z" fill="white"/></g><defs><filter color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" height="26" width="26" x="-1" y="-1"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feColorMatrix in="SourceAlpha" result="hardAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset/><feGaussianBlur stdDeviation="0.5"/><feComposite in2="hardAlpha" operator="out"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.8 0"/><feBlend in2="BackgroundImageFix" mode="normal" result="effect1_dropShadow_3104_799356"/><feBlend in="SourceGraphic" in2="effect1_dropShadow_3104_799356" mode="normal" result="shape"/></filter></defs></svg>');
	        button.addEventListener('mouseenter', toggleMenu);
	        button.addEventListener('click', toggleMenu);

	        const menu = document.createElement('div');
	        menu.id = 'yttw-overflow-menu';
	        menu.appendChild(hiddenControls);

	        visibleControls.prepend(button, menu);

	        function toggleMenu(e) {
	            const playerRect = mainPlayer.getBoundingClientRect();
	            const menuRect = menu.getBoundingClientRect();
	            const buttonRect = button.getBoundingClientRect();

	            if (e.type == 'mousemove' && e.y >= menuRect.y && e.y <= buttonRect.y + button.clientHeight) return;

	            menu.style.left = 0;
	            let left = buttonRect.x - playerRect.x - 12;
	            left -= left + menu.clientWidth / 2 - (buttonRect.x - playerRect.x - 12 + button.clientWidth / 2);

	            if (left + 12 + menu.clientWidth > mainPlayer.clientWidth) {
	                menu.style.left = left - (left + 12 + menu.clientWidth - mainPlayer.clientWidth) - 12 + 'px';
	            } else if (left >= 0) {
	                menu.style.left = left + 'px';
	            }

	            const isOpen = menu.style.visibility == 'visible';
	            menu.style.top = -menu.clientHeight - 12 + 'px';
	            menu.style.visibility = isOpen ? 'hidden' : 'visible';
	            menu.style.opacity = isOpen ? 0 : 1;
	            document[isOpen ? 'removeEventListener' : 'addEventListener']('mousemove', toggleMenu);
	        }

	        ytTweaks.revealButton = {
	            storageChanged() {
	                button.remove();
	                menu.remove();
	            },
	        };
	    }
	}();

	if (settings.videoQuality) {
		const qualities = {
			tiny: 0,
			small: 1,
			medium: 2,
			large: 3,
			hd720: 4,
			hd1080: 5,
			hd1440: 6,
			hd2160: 7,
			highres: 8
		}

		const qualities2 = {
			0: 'auto',
			144: 'tiny',
			240: 'small',
			360: 'medium',
			480: 'large',
			720: 'hd720',
			1080: 'hd1080',
			1440: 'hd1440',
			2160: 'hd2160',
			4320: 'highres'
		}

		const qualitiesArray = Object.keys(qualities);

		let availableQualities, preferredQuality, qualitySetByCode;
		const fallback = settings.vqFallback;

		try {
			preferredQuality = sessionStorage.getItem('yttwVideoQuality');
			overwriteStorageSetItem();
		} catch { }

		if (!preferredQuality) preferredQuality = settings.videoQuality;

		document.addEventListener('loadstart', setQuality, true);

		function setQuality(e) {
			player = e.target.parentElement.parentElement;
			if (!player.className.includes('unstarted-mode')) return;

			qualitySetByCode = true;
			availableQualities = player.getAvailableQualityLevels();

			if (availableQualities.includes(preferredQuality)) {
				player.setPlaybackQualityRange(preferredQuality);
			}

			else if (qualities[preferredQuality] > qualities[availableQualities[0]]) {
				player.setPlaybackQualityRange(availableQualities[0]);
			}

			else if (qualities[preferredQuality] < qualities[availableQualities[availableQualities.length - 2]]) {
				player.setPlaybackQualityRange(availableQualities[availableQualities.length - 2]);
			}

			else {
				if (fallback == 'highest') {
					for (let i = qualities[preferredQuality] + 1; i < qualitiesArray.length; i++) {
						if (availableQualities.includes(qualitiesArray[i])) {
							player.setPlaybackQualityRange(qualitiesArray[i]);
							break;
						}
					}
				} else {
					for (let i = qualities[preferredQuality] - 1; i >= 0; i--) {
						if (availableQualities.includes(qualitiesArray[i])) {
							player.setPlaybackQualityRange(qualitiesArray[i]);
							break;
						}
					}
				}
			}

			qualitySetByCode = false;
		}

		ytTweaks.videoQuality = {
			storageChanged() {
				document.removeEventListener('loadstart', setQuality, true);
				delete ytTweaks.videoQuality;
			},
			handleManuallySetQuality(arg) {
				if (arg[0] == 'yt-player-quality' && !qualitySetByCode) {
					preferredQuality = qualities2[JSON.parse(JSON.parse(arg[1]).data).quality];
					sessionStorage.setItem('yttwVideoQuality', preferredQuality);
				}
			}
		};
	}

	if (settings.changeSpeedOnScroll || settings.changeVolOnScroll || settings.seekOnScroll || settings.zoomOnScroll) {
		ytTweaks.sheet.textContent += `
		.blockHoldFor2x .ytp-speedmaster-overlay {
		  display: none;
		}
	
		.blockHoldFor2x .ytp-chrome-bottom {
		  display: block !important;
		}
		`;

		let preventDefault;

		const changeSpeedOnScroll = settings.changeSpeedOnScroll;
		const changeVolOnScroll = settings.changeVolOnScroll;
		const seekOnScroll = settings.seekOnScroll;
		const zoomOnScroll = settings.zoomOnScroll;

		const speedStep = settings.speedChangePerScroll ?? 0.05;
		const changeSpeedModifier = settings.changeSpeedOnScrollModifier;
		const resetSpeedAction = settings.resetSpeedOnPlayerClick;
		const resetSpeedModifier = settings.resetSpeedOnPlayerClickModifier;

		const volStep = settings.volChangePerScroll ?? 5;
		const changeVolModifier = settings.changeVolOnScrollModifier;
		const toggleMuteAction = settings.toggleMuteOnPlayerClick;
		const toggleMuteModifier = settings.toggleMuteOnPlayerClickModifier;

		const seekFtime = settings.seekOnScrollFtime ?? 5;
		const seekBtime = settings.seekOnScrollBtime ?? 5;
		const seekModifier = settings.seekOnScrollModifier;

		const zoomToCursor = settings.zoomToCursor != false;
		const zoomStep = settings.zoomChangePerScroll ?? 0.5;
		const zoomModifier = settings.zoomOnScrollModifier;
		const cancelZoomAction = settings.cancelZoomOnPlayerClick;
		const cancelZoomModifier = settings.cancelZoomOnPlayerClickModifier;

		document.addEventListener('loadstart', main, true);

		function main(e) {
			player = e.target.parentElement.parentElement;
			if (player.id == 'inline-preview-player') return;
			player.video = e.target;

			if (player.handleWheel == handleWheel) return;
			player.handleWheel = handleWheel;
			HTMLElement.prototype.addEventListener.call(player, 'wheel', handleWheel, true);
			HTMLElement.prototype.addEventListener.call(player, 'click', handleClick, true);
			HTMLElement.prototype.addEventListener.call(player, 'contextmenu', handleCtxMenu, true);
			HTMLElement.prototype.addEventListener.call(player, 'mousedown', handleMousedown, true);
			HTMLElement.prototype.addEventListener.call(player, 'mouseup', handleMouseup, true);
		}

		let ctxMenuEvent;
		function handleCtxMenu(e) {
			if (!e.isTrusted) return;
			if (e.buttons != 2 && e.buttons != 3) handleClick(e);
			// Fallback for Linux because in most distros the context menu is triggered on button press rather than release
			else {
				if (document.body.lastElementChild.matches('.ytp-contextmenu') && document.body.lastElementChild.clientWidth) return;
				if (e.currentTarget.lastElementChild.matches('.ytp-contextmenu') && e.currentTarget.lastElementChild.clientWidth) return;

				e.preventDefault();
				e.stopImmediatePropagation();

				Object.defineProperty(e, 'currentTarget', { value: e.currentTarget });
				Object.defineProperty(e, 'buttons', { value: e.buttons - 2 });
				ctxMenuEvent = e;
			}
		}

		function runFunction(e, func, modifier, clickAction) {
			if (!modifier) {
				if (e.target.parentElement != e.currentTarget && e.target != e.currentTarget.video && e.target != e.currentTarget) return;
				if (e.target.tagName == 'BUTTON') return;
				if (e.altKey || e.shiftKey || e.ctrlKey || e.buttons) return;
			}

			else {
				if (e[modifier] == false) return;
				if (modifier == 1 && e.buttons != 1) return;
				if (modifier == 2 && e.buttons != 2) return;
				if (modifier == e.buttons) preventDefault = true;
			}

			if (clickAction) {
				if (clickAction == 'middleClick') {
					if (e.type != 'mouseup') return;
				}

				else if (clickAction == 'rightClick') {
					if (e.type != 'contextmenu') return;
				}

				else if (e.type != 'click') return;
			}

			e.stopImmediatePropagation();
			e.preventDefault();
			blockHoldFor2x(e);

			// Touchpad scroll = small deltaX/deltaY
			if (Math.abs(e.deltaX) <= 5 && Math.abs(e.deltaY) <= 5) {
				func.throttle(e);
			}

			else func(e, clickAction);
		}

		const ogDescriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate');
		let currSpeed, holdFor2xBlocked;

		Object.defineProperty(HTMLVideoElement.prototype, 'playbackRate', {
			set: function (value) {
				if (holdFor2xBlocked) return;
				ogDescriptor.set.call(this, value);
			},
			get: ogDescriptor.get,
			configurable: true
		});

		function blockHoldFor2x(e) {
			if (!holdFor2xBlocked && e.buttons == 1) {
				holdFor2xBlocked = true;
				e.currentTarget.classList.add('blockHoldFor2x');
				ogDescriptor.set.call(e.currentTarget.video, currSpeed);
				const currTarget = e.currentTarget;
				addEventListener('mouseup', function () {
					if (holdFor2xBlocked) {
						currTarget.setPlaybackRate(currTarget.video.playbackRate);
						currTarget.classList.remove('blockHoldFor2x');
						holdFor2xBlocked = false;
					}
				}, { once: true });
			}
		}

		function getSumOrDifference(e, a, b, c) {
			if (e.deltaY < 0 || e.deltaX > 0) {
				return a + b;
			} else {
				return a - (c || b);
			}
		}

		function handleWheel(e) {
			if (changeSpeedOnScroll) runFunction(e, adjustSpeed, changeSpeedModifier);
			if (changeVolOnScroll) runFunction(e, adjustVolume, changeVolModifier);
			if (seekOnScroll) runFunction(e, adjustTime, seekModifier);
			if (zoomOnScroll) runFunction(e, adjustZoom, zoomModifier);
		}

		function handleClick(e) {
			if (preventDefault) {
				e.stopImmediatePropagation();
				e.preventDefault();
				preventDefault = false;
			}

			if (changeSpeedOnScroll && resetSpeedAction) {
				runFunction(e, adjustSpeed, resetSpeedModifier, resetSpeedAction);
			}

			if (changeVolOnScroll && toggleMuteAction) {
				runFunction(e, adjustVolume, toggleMuteModifier, toggleMuteAction);
			}

			if (zoomOnScroll && cancelZoomAction && e.currentTarget.video.dragMode) {
				runFunction(e, adjustZoom, cancelZoomModifier, cancelZoomAction);
			}
		}

		function handleMousedown(e) {
			if (e.button == 0) currSpeed = e.currentTarget.video.playbackRate;
			else if (e.button == 1) {
				if (changeSpeedOnScroll && resetSpeedAction == 'middleClick') {
					preventDefault(resetSpeedModifier, resetSpeedAction);
				}

				if (changeVolOnScroll && toggleMuteAction == 'middleClick') {
					preventDefault(toggleMuteModifier, toggleMuteAction);
				}

				if (zoomOnScroll && cancelZoomAction == 'middleClick') {
					preventDefault(cancelZoomModifier, cancelZoomAction);
				}

				function preventDefault(modifier) {
					if (modifier == 2 && e.buttons != 6) return;
					if (modifier == 1 && e.buttons != 5) return;
					if (modifier && e[modifier] == false) return;

					e.preventDefault();
				}
			}
		}

		function handleMouseup(e) {
			if (preventDefault && e.button + e.buttons == 0) {
				setTimeout(function () {
					preventDefault = false;
				}, 0);
			}

			else if (e.button == 1) handleClick(e);

			else if (e.button == 2 && ctxMenuEvent) {
				handleClick(ctxMenuEvent);
				e.target.dispatchEvent(ctxMenuEvent);
				ctxMenuEvent = 0;
			}
		}

		function adjustZoom(e, cancel) {
			player = e.currentTarget;
			video = e.currentTarget.video;

			const scale = cancel ? 1 : Math.max(getSumOrDifference(e, videoZoom.getScale(), zoomStep), 1);

			if (zoomToCursor) {
				const position = videoZoom.getPosition();
				videoZoom.set(scale, { x: e.x - position.x, y: e.y - position.y });
			}
			else {
				const translate = videoZoom.getTranslate();
				videoZoom.set(scale, { x: Math.abs(translate.x) + (0.5 * e.currentTarget.video.clientWidth), y: Math.abs(translate.y) + (0.5 * e.currentTarget.video.clientHeight) });
			}
		}

		function adjustSpeed(e, reset) {
			const speed = reset ? normalSpeed : Math.round(getSumOrDifference(e, e.currentTarget.video.playbackRate, speedStep) * 100) / 100;

			e.currentTarget.setPlaybackRate(speed);
			ogDescriptor.set.call(e.currentTarget.video, speed);

			showFeedback(speed + 'x');

			try {
				sessionStorage.setItem('yt-player-playback-rate', JSON.stringify({
					data: speed + '',
					creation: Date.now()
				}))
			} catch { }
		}
		
		const adjustVolume = function() {
			const muteIcon = '<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" fill="#fff"><path d="M11.60 2.08L11.48 2.14L3.91 6.68C3.02 7.21 2.28 7.97 1.77 8.87C1.26 9.77 1.00 10.79 1 11.83V12.16L1.01 12.56C1.07 13.52 1.37 14.46 1.87 15.29C2.38 16.12 3.08 16.81 3.91 17.31L11.48 21.85C11.63 21.94 11.80 21.99 11.98 21.99C12.16 22.00 12.33 21.95 12.49 21.87C12.64 21.78 12.77 21.65 12.86 21.50C12.95 21.35 13 21.17 13 21V3C12.99 2.83 12.95 2.67 12.87 2.52C12.80 2.37 12.68 2.25 12.54 2.16C12.41 2.07 12.25 2.01 12.08 2.00C11.92 1.98 11.75 2.01 11.60 2.08ZM4.94 8.4V8.40L11 4.76V19.23L4.94 15.6C4.38 15.26 3.92 14.80 3.58 14.25C3.24 13.70 3.05 13.07 3.00 12.43L3 12.17V11.83C2.99 11.14 3.17 10.46 3.51 9.86C3.85 9.25 4.34 8.75 4.94 8.4ZM21.29 8.29L19 10.58L16.70 8.29L16.63 8.22C16.43 8.07 16.19 7.99 15.95 8.00C15.70 8.01 15.47 8.12 15.29 8.29C15.12 8.47 15.01 8.70 15.00 8.95C14.99 9.19 15.07 9.43 15.22 9.63L15.29 9.70L17.58 12L15.29 14.29C15.19 14.38 15.12 14.49 15.06 14.61C15.01 14.73 14.98 14.87 14.98 15.00C14.98 15.13 15.01 15.26 15.06 15.39C15.11 15.51 15.18 15.62 15.28 15.71C15.37 15.81 15.48 15.88 15.60 15.93C15.73 15.98 15.86 16.01 15.99 16.01C16.12 16.01 16.26 15.98 16.38 15.93C16.50 15.87 16.61 15.80 16.70 15.70L19 13.41L21.29 15.70L21.36 15.77C21.56 15.93 21.80 16.01 22.05 15.99C22.29 15.98 22.53 15.88 22.70 15.70C22.88 15.53 22.98 15.29 22.99 15.05C23.00 14.80 22.93 14.56 22.77 14.36L22.70 14.29L20.41 12L22.70 9.70C22.80 9.61 22.87 9.50 22.93 9.38C22.98 9.26 23.01 9.12 23.01 8.99C23.01 8.86 22.98 8.73 22.93 8.60C22.88 8.48 22.81 8.37 22.71 8.28C22.62 8.18 22.51 8.11 22.39 8.06C22.26 8.01 22.13 7.98 22.00 7.98C21.87 7.98 21.73 8.01 21.61 8.06C21.49 8.12 21.38 8.19 21.29 8.29Z"/></svg>';

			return function(e, toggleMute) {
				if (toggleMute) {
					if (e.currentTarget.video.muted) {
						e.currentTarget.unMute();
						showFeedback(e.currentTarget.getVolume());
					} else {
						e.currentTarget.mute();
						showFeedback('', muteIcon);
					}
				} else {
					let vol = getSumOrDifference(e, e.currentTarget.getVolume(), volStep);
					if (vol < 0) vol = 0;
					else if (vol > 100) vol = 100;

					e.currentTarget.setVolume(vol);
					showFeedback(vol, e.currentTarget.video.muted ? muteIcon : '');
				}

				try {
					localStorage.setItem('yt-player-volume', JSON.stringify({
						data: `{\"volume\":${e.currentTarget.getVolume()},\"muted\":${e.currentTarget.video.muted}}`,
						expiration: Date.now() + 2592E3 * 1E3,
						creation: Date.now()
					}))
					sessionStorage.setItem('yt-player-volume', JSON.stringify({
						data: `{\"volume\":${e.currentTarget.getVolume()},\"muted\":${e.currentTarget.video.muted}}`,
						creation: Date.now()
					}))
				} catch { }
			}
		}();

		const adjustTime = function () {
			let seekedForward;
			let amountSeeked = 0;
			let timeoutId;

			return function (e) {
				const time = getSumOrDifference(
					e,
					e.currentTarget.video.currentTime,
					(seekBtime < 0 ? seekBtime : seekFtime) * e.currentTarget.video.playbackRate,
					(seekFtime < 0 ? seekFtime : seekBtime) * e.currentTarget.video.playbackRate
				);

				clearTimeout(timeoutId);
				timeoutId = setTimeout(function () {
					amountSeeked = 0;
				}, 1000);

				if ((seekedForward && time - e.currentTarget.video.currentTime < 0 || !seekedForward && time - e.currentTarget.video.currentTime > 0) || (e.currentTarget.video.currentTime < 1 || e.currentTarget.video.currentTime == e.currentTarget.video.duration)) {
					amountSeeked = 0;
				}

				seekedForward = time - e.currentTarget.video.currentTime > 0;
				amountSeeked = amountSeeked + Math.round(time - e.currentTarget.video.currentTime);
				e.currentTarget.video.currentTime = time;
				e.currentTarget.wakeUpControls();
				showFeedback((seekedForward ? '+' : '-') + formatSecToDDHHMMSS(Math.abs(amountSeeked)));
			}
		}();

		let throttleWait = 200;
		adjustSpeed.throttle = throttle(adjustSpeed);
		adjustVolume.throttle = throttle(adjustVolume);
		adjustTime.throttle = throttle(adjustTime);
		adjustZoom.throttle = throttle(adjustZoom);

		function throttle(func) {
			let isWaiting;

			return function () {
				if (!isWaiting) {
					func(...arguments);

					isWaiting = true
					setTimeout(function () {
						isWaiting = false
					}, throttleWait);
				}
			}
		}

		ytTweaks.changeSpeedOnScroll = {
			storageChanged() {
				document.removeEventListener('loadstart', main, true);
				for (const video of document.querySelectorAll('video')) {
					HTMLElement.prototype.removeEventListener.call(video.parentElement.parentElement, 'wheel', handleWheel, true);
					HTMLElement.prototype.removeEventListener.call(video.parentElement.parentElement, 'click', handleClick, true);
					HTMLElement.prototype.removeEventListener.call(video.parentElement.parentElement, 'contextmenu', handleCtxMenu, true);
					HTMLElement.prototype.removeEventListener.call(video.parentElement.parentElement, 'mousedown', handleMousedown, true);
					HTMLElement.prototype.removeEventListener.call(video.parentElement.parentElement, 'mouseup', handleMouseup, true);
				}
			}
		};
	}

	if (settings.videoFocus) {
		let timeoutId;

		ytTweaks.sheet.textContent += `
		.yttw-video-focus {
		  scrollbar-width: none;
		}
	
		.yttw-video-focus :is(#movie_player, ytd-miniplayer, #player.skeleton) {
		  z-index: 2050 !important;
		}
	
		.yttw-video-focus ytd-live-chat-frame:not([collapsed]) {
		  position: relative;
		  z-index: 2050 !important;
		}
	
		/* Z-index is not applied to descendants of an element with a 'view-transition-name' set to a non-none value */
		.ytd-watch-flexy {
		  view-transition-name: none !important;
		}
		`;

		const backdrop = document.createElement('div');
		document.documentElement.appendChild(backdrop);
		backdrop.addEventListener('mouseenter', hideBackdrop);
		backdrop.style = `
		  position: fixed;
		  inset: 0;
		  opacity: 0;
		  visibility: hidden;
		  z-index: 2049;
		  background: rgb(0, 0, 0, ${settings.vfOpacity ?? 0.9});
		  transition: opacity .25s ease-in, visibility .25s;
		  backdrop-filter: blur(${settings.vfBlur ?? 0}px);
		`;

		document.addEventListener('loadstart', main, true);

		function main() {
			if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
				document.removeEventListener('loadstart', main, true);

				if (mainPlayer.matches(':hover')) { showBackdrop(); };
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'mouseenter', showBackdrop);
			}
		}

		function hideBackdrop() {
			timeoutId = setTimeout(function () {
				document.documentElement.classList.remove('yttw-video-focus');
			}, 250);
			backdrop.style.opacity = '0';
			backdrop.style.visibility = 'hidden';
		}

		function showBackdrop() {
			if (document.fullscreenElement) return;
			clearTimeout(timeoutId);
			document.documentElement.classList.add('yttw-video-focus');
			backdrop.style.opacity = '1';
			backdrop.style.visibility = 'visible';
		}

		ytTweaks.videoFocus = {
			storageChanged() {
				document.removeEventListener('loadstart', main, true);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'mouseenter', showBackdrop);
				backdrop.remove();
			}
		};
	}

    if (settings.forceOgAudio) {
        let tracks, href;
        document.addEventListener('playing', setOgAudio, true);

        function setOgAudio(e) {
            if (href == location.href) return;
            href = location.href;

            player = e.target.parentElement.parentElement;
            tracks = player.getAvailableAudioTracks();

            if (!tracks.length || atob(player.getAudioTrack().id.replace(/.*;/g, '')).includes('original')) {
                return;
            }

            for (const p of tracks) {
                if (atob(p.id.replace(/.*;/g, '')).includes('original')) {
                    player.setAudioTrack(p);
                    break;
                }
            }
        }

        ytTweaks.forceOgAudio = {
            storageChanged() {
                document.removeEventListener('playing', setOgAudio, true);
            },
        };
    }

	if (settings.snapshotButton || settings.snapshotToFileHotkey || settings.snapshotToClipHotkey || settings.snapshotToFileAndClipHotkey) {
		const format = settings.snapshotFormat || 'png';
		const quality = settings.snapshotQuality ?? 1;
		const buttonSaveMethod = settings.snapshotButtonSaveMethod || 'file';
		const buttonSaveMethodRc = settings.snapshotButtonSaveMethodRc || 'clipboard';
		const subtitles = settings.snapshotWithSubtitles;
		const button = document.createElement('button');
		const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 15 15" fill="none"><path d="M7 1.5L2 1.5M14.5 12.5L14.5 4.5C14.5 3.94772 14.0523 3.5 13.5 3.5L1.5 3.5C0.947717 3.5 0.500001 3.94772 0.500001 4.5L0.5 12.5C0.5 13.0523 0.947716 13.5 1.5 13.5L13.5 13.5C14.0523 13.5 14.5 13.0523 14.5 12.5ZM9.5 10.5C8.39543 10.5 7.5 9.60457 7.5 8.5C7.5 7.39543 8.39543 6.5 9.5 6.5C10.6046 6.5 11.5 7.39543 11.5 8.5C11.5 9.60457 10.6046 10.5 9.5 10.5Z" stroke="#fff"/></svg>';

		if (settings.snapshotButton) {
			button.addEventListener('click', snapshotButtonClicked);
			button.addEventListener('contextmenu', snapshotButtonClicked);
			ytTweaks.getMessage('video_snapshot').then(function (strg) {
				button.title = strg;
				button.setAttribute('aria-label', strg);
			});
			addPlayerControl(button, icon, settings.hideSnapshotButton);

			function snapshotButtonClicked(e) {
				e.preventDefault();
				e.stopImmediatePropagation();

				const saveMethod = e.type == 'click' ? buttonSaveMethod : buttonSaveMethodRc;
				if (saveMethod == 'file') takeSnapshot(true, false);
				else if (saveMethod == 'clipboard') takeSnapshot(false, true);
				else takeSnapshot(true, true);
			}
		}

		if (settings.snapshotToFileHotkey) {
			ytTweaks.getHotkeys()[settings.snapshotToFileHotkey] = function () {
				takeSnapshot(true, false);
			};
		}

		if (settings.snapshotToClipHotkey) {
			ytTweaks.getHotkeys()[settings.snapshotToClipHotkey] = function () {
				takeSnapshot(false, true);
			};
		}

		if (settings.snapshotToFileAndClipHotkey) {
			ytTweaks.getHotkeys()[settings.snapshotToFileAndClipHotkey] = function () {
				takeSnapshot(true, true);
			};
		}

		const takeSnapshot = function () {
			const a = document.createElement('a');
			const canvas = document.createElement('canvas');
			const context = canvas.getContext('2d');

			return function (saveToFile, saveToClip) {
				getPlayerAndVideo();
				showFeedback('', icon);

				canvas.width = video.videoWidth;
				canvas.height = video.videoHeight;

				context.drawImage(video, 0, 0, canvas.width, canvas.height);

				if (subtitles) includeSubtitles();

				if (saveToFile) canvas.toBlob(function (blob) {
					a.href = URL.createObjectURL(blob);
					a.download = navigator.mediaSession.metadata.artist + ' - ' + navigator.mediaSession.metadata.title + ' - ' + video.currentTime + '.' + format;
					a.click();
				}, `image/${format}`, quality);

				if (saveToClip) canvas.toBlob(function (blob) {
					navigator.clipboard.write([
						new ClipboardItem({ 'image/png': blob })
					]);
				}, 'image/png', quality);
			}

			function includeSubtitles() {
				const captions = player.querySelectorAll('.ytp-caption-segment');
				const videoRect = video.getBoundingClientRect();

				let outsideBottom = 0;
				let outsideTop = 0;
				let outsideLeft = 0
				let outsideRight = 0;

				for (const caption of captions) {
					if (caption.clientWidth > video.clientWidth) {
						caption.style.width = video.clientWidth + 'px';
						caption.style.boxSizing = 'border-box';
					}

					const capRect = caption.getBoundingClientRect();

					const num = videoRect.y + video.clientHeight - (capRect.y + caption.clientHeight);
					const num2 = capRect.y - videoRect.y;
					const num3 = capRect.x - videoRect.x;
					const num4 = videoRect.x + video.clientWidth - (capRect.x + caption.clientWidth);

					if (num < 0 && !(outsideBottom < num)) outsideBottom = num;
					if (num2 < 0 && !(outsideTop < num2)) outsideTop = num2;
					if (num3 < 0 && !(outsideLeft < num3)) outsideLeft = num3;
					if (num4 < 0 && !(outsideRight < num4)) outsideRight = num4;
				}

				for (const caption of captions) {
					const scaleX = video.videoWidth / video.clientWidth;
					const capRect = caption.getBoundingClientRect();
					const fontSize = +caption.style.fontSize.replace('px', '') * scaleX;
					const y = (capRect.y - videoRect.y + (outsideBottom ? outsideBottom : Math.abs(outsideTop))) * scaleX;
					const x = (capRect.x - videoRect.x + (outsideRight ? outsideRight : Math.abs(outsideLeft))) * scaleX;

					const width = caption.clientWidth * scaleX;
					const height = caption.clientHeight * scaleX;

					context.fillStyle = caption.style.backgroundColor;
					context.fillRect(x, y, width, height);

					context.font = fontSize + 'px ' + caption.style.fontFamily;
					context.fillStyle = caption.style.color;
					context.textBaseline = 'middle';
					context.textAlign = 'center';

					const whiteSpace = /\s/g.test(caption.textContent) ? ' ' : '';
					const words = whiteSpace ? caption.textContent.split(' ') : [...caption.textContent];
					const lines = [words[0]];

					for (let i = 0; i < words.length - 1; i++) {
						if (context.measureText(lines[lines.length - 1] + whiteSpace + words[i + 1]).width > width) {
							lines.push(words[i + 1]);
						}

						else lines[lines.length - 1] += whiteSpace + words[i + 1];
					}

					for (let i = 0; i < lines.length; i++) {
						context.fillText(lines[i], x + (width / 2), y + (height / lines.length) / 2 + height / lines.length * i);
					}
				}

				for (const caption of captions) {
					caption.style.width = '';
					caption.style.boxSizing = '';
				}
			}
		}();

		ytTweaks.videoSnapshot = {
			storageChanged() {
				button.remove();
			},
		};
	}

	if (settings.playOneVideoAtAtime) {
		const bc = new BroadcastChannel('yttwPlayOneVideoAtAtime');
		let tabId, autoPaused, resumeStack, playingEvtCanceled, pauseEvtCanceled;

		addEventListener('playing', videoStarted, true);

		if (settings.autoResume) {
			tabId = crypto.randomUUID();
			resumeStack = [];

			addEventListener('pause', videoStopped, true);
			addEventListener('volumechange', handleMute, true);
			addEventListener('focus', resumeVideo);
			addEventListener('beforeunload', videoStopped);
			HTMLVideoElement.prototype.removeAttribute = function (attr) {
				if (attr == 'src') videoStopped();
				return HTMLElement.prototype.removeAttribute.call(this, attr);
			};
		}

		bc.addEventListener('message', function (e) {
			if (Array.isArray(e.data)) {
				resumeStack = e.data;
			}
			else if (e.data == 'resume') {
				if (resumeStack?.[0] == tabId) resumeVideo(e);
			}
			else if (video?.paused == false) {
				if (e.data.silentTab || video.muted) return;

				if (!document.hasFocus()) pauseVideo(e);
				else bc.postMessage({ tabId: tabId });
			}
		});

		function addTabIdToStack() {
			if (!resumeStack.includes(tabId)) {
				resumeStack.unshift(tabId);
				bc.postMessage(resumeStack);
			}
		}

		function removeTabIdFromStack() {
			if (resumeStack.indexOf(tabId) >= 0) {
				resumeStack.splice(resumeStack.indexOf(tabId), 1);
				bc.postMessage(resumeStack);
			}
		}

		function resumeVideo(e) {
			if (autoPaused) {
				video.play();
				autoPaused = false;
				resumeStack.tabWithAudioPlaying = tabId;
				removeTabIdFromStack();
				playingEvtCanceled = e.type == 'message';
			}
		}

		function pauseVideo(e) {
			video.pause();
			document.exitPictureInPicture?.();

			if (!settings.autoResume) return;
			autoPaused = true;
			resumeStack.tabWithAudioPlaying = e.data.tabId;
			addTabIdToStack();
			pauseEvtCanceled = true;
		}

		function handleMute(e) {
			if (e.target.muted && resumeStack.tabWithAudioPlaying == tabId) {
				bc.postMessage('resume');
				e.target.isMuted = true;
			}
			else if (e.target.isMuted && !e.target.muted && !e.target.paused) {
				bc.postMessage({ tabId: tabId });
				e.target.isMuted = false;
			}
		}

		function videoStopped() {
			if (pauseEvtCanceled) pauseEvtCanceled = false;
			else if (autoPaused) removeTabIdFromStack();
			else if (resumeStack.tabWithAudioPlaying == tabId) bc.postMessage('resume');
		}

		function videoStarted(e) {
			if (playingEvtCanceled) playingEvtCanceled = false;
			else {
				video = e.target;
				video.isMuted = video.muted;

				bc.postMessage({ tabId: tabId, silentTab: video.muted });
			}
		}

		ytTweaks.playOneVideoAtAtime = {
			storageChanged() {
				bc.close();
				removeEventListener('playing', videoStarted, true);
				removeEventListener('pause', videoStopped, true);
				removeEventListener('volumechange', handleMute, true);
				removeEventListener('focus', resumeVideo);
				removeEventListener('beforeunload', videoStopped);
			}
		};
	}

	if (settings.disableAutoPause) {
		document.addEventListener('pause', handleVideoUnpause, true);

		function handleVideoUnpause(e) {
			const dialog = document.body.querySelector('yt-confirm-dialog-renderer');

			if (dialog?.parentElement.__data.opened) {
				e.target.play();
				dialog.querySelector('button').click();
			}
		}

		ytTweaks.disableAutoPause = {
			storageChanged() {
				document.removeEventListener('pause', handleVideoUnpause, true);
			}
		};
	}

	if (settings.disablePlAutoPlay) {
		ytTweaks.sheet.textContent += `  
		#yttw-playlist-autoplay-button {
		  position: relative;
		  height: 40px;
		  width: 40px;
		  display: flex;
		  justify-content: center;
		  align-items: center;
		  border-radius: 50%;
		  margin-right: 8px;
		  margin-left: -8px;
		  cursor: pointer;
		}
	
		#yttw-playlist-autoplay-button input {
		  appearance: none;
		}
	
		#yttw-playlist-autoplay-button svg {
		  stroke: var(--tffc2fd3a644f6275);
		  opacity: 0.45;
		}

		#yttw-playlist-autoplay-button input:checked + svg {
		  opacity: 1; 
		}
		`;

		let ypm, actions, autoPlay;
		const label = document.createElement('label');
		const input = document.createElement('input');
		label.id = 'yttw-playlist-autoplay-button';
		input.type = 'checkbox';
		label.appendChild(input);
		try {
			autoPlay = localStorage.getItem("playlistAutoPlay") || false;
		} catch {
			autoPlay = false;
		}
		input.checked = +autoPlay ? true : false;
		autoPlay = input.checked;
		label.insertAdjacentHTML('beforeend', `
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">
			  <path d="M8 17.1783V6.82167C8 6.03258 8.87115 5.55437 9.53688 5.97801L17.6742 11.1563C18.2917 11.5493 18.2917 12.4507 17.6742 12.8437L9.53688 18.022C8.87115 18.4456 8 17.9674 8 17.1783Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
			</svg>
			`);
		
		ytTweaks.getMessage('toggle_auto_play').then(function (strg) {
			label.title = strg;
			input.setAttribute('aria-label', strg);
		});

		input.addEventListener('change', function (e) {
			if (e.target.checked) {
				autoPlay = 1;
				toggleAutoPlay(true);
				localStorage.setItem("playlistAutoPlay", 1);

			} else {
				autoPlay = 0;
				toggleAutoPlay(false);
				localStorage.setItem("playlistAutoPlay", 0);
			}
		});

		document.addEventListener('yt-player-updated', main);

		function main() {
			if ((actions = document.getElementById('playlist-actions'))) {
				document.removeEventListener('yt-player-updated', main);

				ypm = document.querySelector('yt-playlist-manager');
				actions.prepend(label);
				if (!autoPlay) toggleAutoPlay(false);
			}
		}

		function toggleAutoPlay(boolean) {
			Object.defineProperty(ypm.polymerController, 'canAutoAdvance_', {
				get: function () { return boolean; },
				set: ytTweaks.noop,
				configurable: true
			});
		}

		ytTweaks.disablePlAutoPlay = {
			storageChanged() {
				if (ypm) toggleAutoPlay(true);
				label.remove();
				document.removeEventListener('yt-player-updated', main);
			}
		};
	}

	if (settings.disableNumHotkeys) {
		ytTweaks.listenForHotkeys();

		const keys = {
			topRow: settings.dnhTopRow == '0' ? 'Digit0' : settings.dnhTopRow != '' ? `${settings.dnhTopRow != '1-9' ? 'Digit0' : ''} Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9` : '',
			numpad: settings.dnhNumpad == '0' ? 'Numpad0' : settings.dnhNumpad != '' ? `${settings.dnhNumpad != '1-9' ? 'Numpad0' : ''} Numpad1 Numpad2 Numpad3 Numpad4 Numpad5 Numpad6 Numpad7 Numpad8 Numpad9` : '',
			home: settings.dnhHome != false ? 'Home' : '',
			end: settings.dnhEnd != false ? 'End' : ''
		}

		const strg = keys.topRow + keys.numpad + keys.home + keys.end;

		ytTweaks.disableNumHotkeys = {
			main: function (e) {
				if (strg.includes(e.code)) e.stopImmediatePropagation();
			},
			storageChanged() {
				delete ytTweaks.disableNumHotkeys;
			}
		};
	}

	if (settings.autoScrollShorts) {
		ytTweaks.sheet.textContent += `
		 #yttw-shorts-autoplay-button {
		  appearance: none;
		  -webkit-tap-highlight-color: transparent;
		  position: relative;
		  height: 14.4px;
		  width: 36px;
		  border-radius: 14.4px;
		  cursor: pointer;
		  outline-offset: 2px !important;
		  box-shadow: 0px 4px 32px 0px rgba(0, 0, 0, .5);
		  opacity: 0;
		  transition: opacity .1s cubic-bezier(.4,0,1,1);
		}
	
		:hover > label  #yttw-shorts-autoplay-button {
		  opacity: 1;
		}
	
		 #yttw-shorts-autoplay-button:after {
		  content: '';
		  width: 100%;
		  height: 100%;
		  display: inline-block;
		  border-radius: 100px;
		  clear: both;
		  background: rgba(255, 255, 255, 0.3);
		  transition: background-color linear 0.08s;
		}
		
		 #yttw-shorts-autoplay-button:before {
		  content: '';
		  height: 20.4px;
		  width: 20.4px;
		  display: block;
		  position: absolute;
		  left: 0;
		  top: -3px;
		  border-radius: 50%;
		  background-image: url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxNyAxNyIgZmlsbD0ibm9uZSI+PGRlZnMgLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZD0iTTguNSAxNmE3LjUgNy41IDAgMTAwLTE1IDcuNSA3LjUgMCAwMDAgMTV6IiBmaWxsPSIjNzE3MTcxIiAvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBkPSJNMTcgOC41YTguNSA4LjUgMCAxMS0xNyAwIDguNSA4LjUgMCAwMTE3IDB6bS0xIDBhNy41IDcuNSAwIDExLTE1IDAgNy41IDcuNSAwIDAxMTUgMHoiIGZpbGw9IiMwMDAiIGZpbGwtb3BhY2l0eT0iLjE1IiAvPjxwYXRoIGQ9Ik01LjUgMTJoMlY1aC0ydjd6TTkuNSA1djdoMlY1aC0yeiIgZmlsbD0iI2ZmZiIgLz48L3N2Zz4=);
		  box-shadow: 0 0 0 1px rgba(0, 0, 0, .1), 0 2px 3px 0 rgba(0, 0, 0, .2);
		  transition: transform linear 0.1s, background-color linear 0.1s;
		}
		
		 #yttw-shorts-autoplay-button:checked:before {
		  background-image: url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxNyAxNyIgZmlsbD0ibm9uZSI+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0xNyA4LjVhOC41IDguNSAwIDExLTE3IDAgOC41IDguNSAwIDAxMTcgMHptLTUgMEw2LjUgNXY3TDEyIDguNXptLTEuODYgMEw3LjUgNi44MnYzLjM2bDIuNjQtMS42OHpNOC41IDE2YTcuNSA3LjUgMCAxMDAtMTUgNy41IDcuNSAwIDAwMCAxNXoiIGZpbGw9IiMwMDAiIGZpbGwtb3BhY2l0eT0iLjE1IiAvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBkPSJNMTYgOC41YTcuNSA3LjUgMCAxMS0xNSAwIDcuNSA3LjUgMCAwMTE1IDB6bS00IDBMNi41IDEyVjVMMTIgOC41eiIgZmlsbD0iI2ZmZiIgLz48L3N2Zz4=);
		  transform: translateX(15.6px);
		  transition: transform linear 0.1s, background-color linear 0.1s;
		}
		`;

		let label = document.createElement('label');
		let autoPlay;
		label.style = `
		position: absolute; 
		right: 16px; 
		top: 74px; 
		z-index: 99;
		display: flex; 
		width: 48px; 
		height: 48px; 
		justify-content: center; 
		align-items: center; 
		cursor: pointer; 
		`;
		try {
			autoPlay = localStorage.getItem("shortsAutoPlay") || true;
		} catch {
			autoPlay = true;
		}
		const input = document.createElement('input');
		label.appendChild(input);
		input.type = 'checkbox';
		input.checked = +autoPlay ? true : false;
		input.id = 'yttw-shorts-autoplay-button';
		autoPlay = input.checked;

		ytTweaks.getMessage('toggle_auto_play').then(function (strg) {
			label.title = strg;
			input.setAttribute('aria-label', strg);
		});

		let el, el2;

		input.addEventListener('change', function (e) {
			if (e.target.checked) {
				autoPlay = 1;
				localStorage.setItem("shortsAutoPlay", 1);
			} else {
				autoPlay = 0;
				localStorage.setItem("shortsAutoPlay", 0);
			}
		});

		document.addEventListener('ended', scrollToNextShort, true);
		document.addEventListener('loadstart', appendToggleButton, true);

		function scrollToNextShort(e) {
			if (window.location.pathname.includes('shorts')) {
				el = el || e.target.closest('ytd-shorts');
				el2 = e.target.closest('.reel-video-in-sequence-new').nextElementSibling;
				if (autoPlay && el2.tagName != 'DOM-REPEAT') {
					if (!settings.shortsAutoScrollAlwaysOn && el.querySelector('[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"')) return;
					el.loadVideo(+el2.id);
					el2.scrollIntoView();
					setTimeout(function () {
						if (el2.__dataHost.__data.item.command.reelWatchEndpoint.adClientParams) {
							el2 = el2.nextElementSibling;
							el.loadVideo(+el2.id);
							el2.scrollIntoView();
						}
					}, 1000)
				}
			}
		}

		function appendToggleButton(e) {
			if (window.location.pathname.includes('shorts')) {
				e.target.parentElement.after(label);
				e.target.removeAttribute('loop');
				Object.defineProperty(e.target, 'loop', {
					get: function () { return false; },
					set: ytTweaks.noop,
					configurable: true
				});
			}
		}

		ytTweaks.autoScrollShorts = {
			storageChanged() {
				label.remove();
				document.removeEventListener('ended', scrollToNextShort, true);
				document.removeEventListener('loadstart', appendToggleButton, true);
			}
		};
	}

	if (settings.disableShortsLooping) {
		const ogDescriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'loop');

		Object.defineProperty(HTMLVideoElement.prototype, 'loop', {
			set: function (value) {
				if (location.pathname.includes('shorts')) return;
				ogDescriptor.set.call(this, value);
			},
			get: ogDescriptor.get,
			configurable: true
		});

		ytTweaks.disableShortsLooping = {
			storageChanged() {
				Object.defineProperty(HTMLVideoElement.prototype, 'loop', {
					set: ogDescriptor.set,
					get: ogDescriptor.get,
					configurable: true
				});
			}
		};
	}

	if (settings.pinOnScroll || settings.pinUnpinHotkey) {
		const size = settings.pinnedVideoSize?.match(/\d+/g) || [480, 270];
		const gap = settings.floatingPinnedVideo ?? 10;
		const position = settings.pinnedVideoPosition || 'Bottom right';
		const header = settings.pinnedVideoBelowHeader ? settings.compactHeaderBar ? 36 : 56 : 0;
		const cssProp = {
			top: 'initial',
			bottom: 'initial',
			right: 'initial',
			left: 'initial',
			transform: 'initial'
		};

		if (position.startsWith('Bottom')) {
			cssProp.bottom = gap + 'px';
		}

		else if (position.startsWith('Center')) {
			cssProp.bottom = '50vh';
			cssProp.transform = 'translateY(50%)';
		}

		else if (position.startsWith('Top')) {
			cssProp.top = gap + header + 'px';
		}

		if (position.endsWith('right')) {
			cssProp.right = gap + 'px';
		}

		else if (position.endsWith('left')) {
			cssProp.left = gap + 'px';
		}

		else if (position.endsWith('center')) {
			cssProp.right = '50vw';
			cssProp.transform = 'translateX(50%)';
		}

		ytTweaks.sheet.textContent += `	
		ytd-watch-flexy .yttw-sticky-player {
		  position: fixed !important;
		  width: ${size[0]}px !important;
		  height: ${size[1]}px !important;
		  top: ${cssProp.top} !important;
		  bottom: ${cssProp.bottom} !important;
		  right: ${cssProp.right} !important;
		  left: ${cssProp.left} !important;
		  transform: ${cssProp.transform};
		  z-index: 2050 !important;
		  border-radius: ${settings.pinnedVideoRoundCorners ?? '12'}px !important;
		  background: black;
		  box-shadow: 0px 4px 32px 0px rgba(0, 0, 0, 0.3);
		}
	
		ytd-watch-flexy .yttw-sticky-player:hover > .yttw-sticky-player-button { 
		  opacity: 1;
		  visibility: visible;
		}
	
		.yttw-sticky-player-button {
		  display: initial !important;
		  opacity: 0;
		  visibility: hidden;
		  position: absolute;
		  top: 10px;
		  left: 10px;
		  width: 10.00125%;
		  height: 17.78%;
		  max-width: 45px;
		  max-height: 45px;
		  min-width: 38px;
		  min-height: 38px;
		  border-radius: 100%;
		  z-index: 999;
		  background-color: rgba(0, 0, 0, 0.6);
		  transition: opacity .25s cubic-bezier(0,0,.2,1), visibility .25s;
		  font-family: inherit;
		  border: initial;
		  cursor: pointer;
		}
	
		/* Z-index is not applied to descendants of an element with a 'view-transition-name' set to a non-none value */
		.ytd-watch-flexy {
		  view-transition-name: none !important;
		}
		`;

		const enableOnScroll = settings.pinOnScroll;

		const div = document.createElement('div');
		div.style = `
		position: absolute;
		top: -69px;
		height: 1px;
		`;

		const userScrolled = new IntersectionObserver(toggleStickyPlayer);

		const buttons = [document.createElement('button'), document.createElement('button')];
		buttons[0].classList.add('yttw-sticky-player-button');
		buttons[1].classList.add('yttw-sticky-player-button');
		buttons[0].insertAdjacentHTML('afterbegin', `<svg viewBox="-235 -240 945 945" fill="white"><polygon points="512,59.076 452.922,0 256,196.922 59.076,0 0,59.076 196.922,256 0,452.922 59.076,512 256,315.076 452.922,512 512,452.922 315.076,256"></polygon></svg>`);
		buttons[1].insertAdjacentHTML('afterbegin', `<svg viewBox="2 1.5 20 20" fill="white"><path d="m7.997 10 3.515-3.79a.672.672 0 0 1 .89-.076l.086.075L16 10l-3 .001V18h-2v-7.999L7.997 10z"></path></svg>`);
		buttons[1].style = 'left: initial; right: 10px;';

		buttons[0].addEventListener('click', function () {
			mainPlayer.classList.remove('yttw-sticky-player');
		});

		buttons[1].addEventListener('click', function () {
			window.scrollTo({ top: 0 });
		});

		let videoIsOutOfView, below;

		document.addEventListener('yt-player-updated', main);

		function main() {
			if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
				document.removeEventListener('yt-player-updated', main);

				mainPlayer.append(...buttons);

				below = document.getElementById('below');
				below.style.position = 'relative';
				below.appendChild(div);
				below.addEventListener('click', blockTimeStampScroll, true);

				userScrolled.observe(div);
			}
		}

		function toggleStickyPlayer(entries) {
			if (entries[0].boundingClientRect.height) {
				if (entries[0].isIntersecting) {
					mainPlayer.classList.remove('yttw-sticky-player');
					window.dispatchEvent(new Event('orientationchange'));
					videoIsOutOfView = 0;
				} else {
					videoIsOutOfView = 1;

					if (enableOnScroll) {
						const video = mainPlayer.querySelector('video');
						if (video.paused || video.currentTime == video.duration) return;

						mainPlayer.classList.add('yttw-sticky-player');
						window.dispatchEvent(new Event('orientationchange'));
					}
				}
			}
		}

		function blockTimeStampScroll(e) {
			const time = e.target.href?.match(/(?<=t=)\d+/);

			if (time) {
				const video = mainPlayer.querySelector('video');
				video.currentTime = time;
				video.play();
				e.stopPropagation();
				e.preventDefault();

				if (videoIsOutOfView && !mainPlayer.className.includes('yttw-sticky-player')) {
					mainPlayer.classList.add('yttw-sticky-player');
					window.dispatchEvent(new Event('orientationchange'));
				}
			}
		}

		if (settings.pinUnpinHotkey) {
			ytTweaks.getHotkeys()[settings.pinUnpinHotkey] = function () {
				mainPlayer.classList.toggle('yttw-sticky-player');
				window.dispatchEvent(new Event('orientationchange'));
			};
		}

		ytTweaks.pinVideoOnScroll = {
			storageChanged() {
				document.removeEventListener('yt-player-updated', main);
				below?.removeEventListener('click', blockTimeStampScroll, true);
				div.remove();
				buttons[0].remove();
				buttons[1].remove();
			}
		};
	}

	if (settings.autoPipOnTabChange) {
		try {
			navigator.mediaSession.setActionHandler('enterpictureinpicture', async function () {
				getPlayerAndVideo();
				await video.requestPictureInPicture();
				if (video.paused) document.exitPictureInPicture();
			});
		} catch { }
	}

	if (settings.togglePipHotkey) {
		ytTweaks.getHotkeys()[settings.togglePipHotkey] = function () {
			getPlayerAndVideo();
			if (document.pictureInPictureElement) document.exitPictureInPicture();
			else video.requestPictureInPicture();
		};
	}

	if (settings.seekFbutton || settings.seekBbutton || settings.seekFhotkeys || settings.seekBhotkeys) {
		const icon = '<svg xmlns="http://www.w3.org/2000/svg" fill="#fff" version="1.1" width="24px" height="24px" viewBox="0 0 593.912 593.912"><path d="M564.34,246.605L334.045,113.644c-8.852-5.111-18.896-7.813-29.047-7.813l0,0l0,0c-32.071,0-58.163,26.093-58.163,58.163     v41.521L87.709,113.644c-8.852-5.111-18.896-7.813-29.046-7.813h0l0,0c-32.071,0-58.163,26.093-58.163,58.163v265.923     c0,32.07,26.092,58.164,58.164,58.164c10.149,0,20.193-2.703,29.045-7.812l159.127-91.873v41.521     c0,32.07,26.092,58.164,58.164,58.164c10.15,0,20.193-2.703,29.045-7.812l230.297-132.963     c9.16-5.289,16.695-12.941,21.787-22.129c4.766-8.598,7.283-18.355,7.283-28.221c0-9.867-2.518-19.625-7.283-28.222     C581.035,259.546,573.502,251.894,564.34,246.605z M542.922,310.206L312.625,443.167c-2.465,1.424-5.078,2.072-7.625,2.072     c-7.993,0-15.324-6.391-15.324-15.322v-66.254v-49.469v-34.478v-49.467v-66.254c0-8.932,7.332-15.323,15.324-15.324     c2.547,0,5.16,0.65,7.625,2.073l230.297,132.962C553.121,289.594,553.121,304.317,542.922,310.206z M66.29,443.167     c-2.465,1.424-5.08,2.072-7.626,2.072c-7.993,0-15.324-6.391-15.324-15.322V163.995c0-8.932,7.332-15.323,15.324-15.324     c2.547,0,5.161,0.65,7.626,2.073l180.546,104.238v83.946L66.29,443.167z"/><path d="M305,488.581c-32.348,0-58.664-26.316-58.664-58.664v-40.655L87.959,480.701c-8.93,5.155-19.061,7.88-29.295,7.88     C26.316,488.581,0,462.265,0,429.917V163.994c0-32.347,26.316-58.663,58.663-58.663c10.238,0,20.369,2.725,29.297,7.88     l158.376,91.438v-40.655c0-32.347,26.316-58.663,58.663-58.663c10.238,0,20.369,2.725,29.297,7.88L564.59,246.172     c9.238,5.333,16.838,13.051,21.977,22.32c4.806,8.669,7.346,18.512,7.346,28.464c0,9.951-2.54,19.793-7.346,28.463     c-5.136,9.267-12.734,16.984-21.975,22.319L334.295,480.701C325.364,485.856,315.234,488.581,305,488.581z M247.336,387.529     v42.388c0,31.796,25.868,57.664,57.664,57.664c10.06,0,20.017-2.679,28.795-7.745l230.297-132.963     c9.083-5.245,16.553-12.831,21.6-21.938c4.724-8.522,7.221-18.197,7.221-27.979c0-9.783-2.497-19.458-7.221-27.979     c-5.051-9.11-12.521-16.696-21.602-21.938L333.795,114.077c-8.775-5.067-18.733-7.746-28.797-7.746     c-31.795,0-57.663,25.868-57.663,57.663v42.388L87.459,114.077c-8.776-5.067-18.734-7.746-28.796-7.746     C26.868,106.332,1,132.199,1,163.994v265.923c0,31.796,25.868,57.664,57.664,57.664c10.059,0,20.017-2.679,28.795-7.745     L247.336,387.529z M305,445.739c-8.726,0-15.824-7.098-15.824-15.822V163.995c0-8.724,7.099-15.823,15.824-15.824l0,0     c2.766,0,5.416,0.72,7.875,2.14l230.297,132.962c4.946,2.855,7.899,7.971,7.899,13.682c0,5.713-2.953,10.828-7.899,13.684     L312.875,443.6C310.418,445.02,307.768,445.739,305,445.739z M305,149.171c-8.174,0.001-14.824,6.651-14.824,14.824v265.922     c0,8.173,6.65,14.822,14.824,14.822c2.59,0,5.071-0.675,7.375-2.005l230.297-132.961c4.634-2.676,7.399-7.467,7.399-12.818     c0-5.35-2.767-10.141-7.399-12.816L312.375,151.177C310.069,149.846,307.588,149.171,305,149.171L305,149.171z M58.664,445.739     c-8.726,0-15.824-7.098-15.824-15.822V163.995c0-8.724,7.099-15.823,15.824-15.824l0,0c2.766,0,5.416,0.72,7.876,2.14     l180.796,104.383v84.524l-0.25,0.144L66.54,443.6C64.082,445.02,61.432,445.739,58.664,445.739z M58.664,149.171     c-8.174,0.001-14.824,6.651-14.824,14.824v265.922c0,8.173,6.65,14.822,14.824,14.822c2.591,0,5.072-0.675,7.376-2.005     L246.335,338.64v-83.369L66.04,151.177C63.734,149.846,61.252,149.171,58.664,149.171L58.664,149.171z"/></svg>';
		const seekFbutton = document.createElement('button');
		const seekBbutton = document.createElement('button');

		if (settings.seekBbutton) {
			seekBbutton.style.scale = '-1 1';
			addPlayerControl(seekBbutton, icon, settings.hideSeekBbutton);
			ytTweaks.getMessage('seek_video_backward').then(function(strg) {
				seekBbutton.title = strg;
				seekBbutton.setAttribute('aria-label', strg);
			});
			seekBbutton.addEventListener('click', function () {
				seekBy(-(settings.seekBbuttonBtime ?? 5));
			});
		}

		if (settings.seekFbutton) {
			addPlayerControl(seekFbutton, icon, settings.hideSeekFbutton);
			ytTweaks.getMessage('seek_video_forward').then(function(strg) {
				seekFbutton.title = strg;
				seekFbutton.setAttribute('aria-label', strg);
			});
			seekFbutton.addEventListener('click', function () {
				seekBy(settings.seekFbuttonFtime ?? 5);
			});
		}

		if (settings.seekFhotkeys) {
			for (const p in settings.seekFhotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					seekBy(settings.seekFhotkeys[p]);
				};
			}
		}

		if (settings.seekBhotkeys) {
			for (const p in settings.seekBhotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					seekBy(-settings.seekBhotkeys[p]);
				};
			}
		}

		const seekBy = function () {
			let seekedForward;
			let amountSeeked = 0;
			let timeoutId;

			return function (stepSize) {
				getPlayerAndVideo();
				const time = video.currentTime + stepSize * video.playbackRate;

				clearTimeout(timeoutId);
				timeoutId = setTimeout(function () {
					amountSeeked = 0;
				}, 1000);

				if ((seekedForward && time - video.currentTime < 0 || !seekedForward && time - video.currentTime > 0) || (video.currentTime < 1 || video.currentTime == video.duration)) {
					amountSeeked = 0;
				}

				seekedForward = time - video.currentTime > 0;
				amountSeeked = amountSeeked + Math.round(time - video.currentTime);
				video.currentTime = time;
				player.wakeUpControls();
				showFeedback((seekedForward ? '+' : '-') + formatSecToDDHHMMSS(Math.abs(amountSeeked)));
			}
		}();

		ytTweaks.videoSeeking = {
			storageChanged() {
				seekBbutton.remove();
				seekFbutton.remove();
			}
		};
	}

	if (settings.increaseSpeedButton || settings.decreaseSpeedButton || settings.normalSpeedButton || settings.increaseSpeedHotkeys || settings.decreaseSpeedHotkeys || settings.resetSpeedHotkey || settings.customSpeedHotkeys) {
		const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="#fff"><path d="M12 1c1.44 0 2.87.28 4.21.83a11 11 0 0 1 3.45 2.27l-1.81 1.05A9 9 0 0 0 3 12a9 9 0 0 0 18-.00l-.01-.44a8.99 8.99 0 0 0-.14-1.20l1.81-1.05A11.00 11.00 0 0 1 10.51 22.9 11 11 0 0 1 12 1Zm7.08 6.25-7.96 3.25a1.74 1.74 0 1 0 1.73 2.99l6.8-5.26a.57.57 0 0 0-.56-.98Z"/></svg>';
		const incrButton = document.createElement('button');
		const decrButton = document.createElement('button');
		const resetButton = document.createElement('button');

		if (settings.decreaseSpeedButton) {
			decrButton.style.scale = '-1 1';
			ytTweaks.getMessage('decrease_speed').then(function(strg) {
				decrButton.title = strg;
				decrButton.setAttribute('aria-label', strg);
			});
			decrButton.addEventListener('click', function () {
				getPlayerAndVideo();
				setSpeed(-(settings.decrSpeedButtonStepSize ?? 0.5));
			});
			addPlayerControl(decrButton, icon, settings.hideDecrSpeedButton);
		}

		if (settings.normalSpeedButton) {
			ytTweaks.getMessage('normal_speed').then(function(strg) {
				resetButton.title = strg;
				resetButton.setAttribute('aria-label', strg);
			});
			resetButton.addEventListener('click', function() {
				setSpeed();
			});
			addPlayerControl(resetButton, icon, settings.hideNormalSpeedButton);
			resetButton.children[0].style.rotate = '-60deg';
		}

		if (settings.increaseSpeedButton) {
			ytTweaks.getMessage('increase_speed').then(function(strg) {
				incrButton.title = strg;
				incrButton.setAttribute('aria-label', strg);
			});
			incrButton.addEventListener('click', function () {
				getPlayerAndVideo();
				setSpeed(settings.incrSpeedButtonStepSize ?? 0.5);
			});
			addPlayerControl(incrButton, icon, settings.hideIncrSpeedButton); 
		}

		if (settings.increaseSpeedHotkeys) {
			for (const p in settings.increaseSpeedHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					setSpeed(settings.increaseSpeedHotkeys[p]);
				};
			}
		}

		if (settings.decreaseSpeedHotkeys) {
			for (const p in settings.decreaseSpeedHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					setSpeed(-settings.decreaseSpeedHotkeys[p]);
				};
			}
		}

		if (settings.resetSpeedHotkey) {
			ytTweaks.getHotkeys()[settings.resetSpeedHotkey] = setSpeed;
		}

		if (settings.customSpeedHotkeys) {
			for (const p in settings.customSpeedHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					setSpeed('', settings.customSpeedHotkeys[p]);
				};
			}
		}

		function setSpeed(stepSize, speed) {
			getPlayerAndVideo();
			speed = stepSize ? Math.round((video.playbackRate + stepSize) * 100) / 100 : speed ? speed : normalSpeed;
			player.setPlaybackRate(speed);
			video.playbackRate = speed;
			showFeedback(speed + 'x');

			try {
				sessionStorage.setItem('yt-player-playback-rate', JSON.stringify({
					data: speed + '',
					creation: Date.now()
				}))
			} catch { }
		}

		ytTweaks.speedControl = {
			storageChanged() {
				incrButton.remove();
				decrButton.remove();
				resetButton.remove();
			}
		};
	}

	if (settings.videoSpeed || settings.channelSpeedButton || settings.setChannelSpeedHotkey || settings.perChannelSpeeds) {
		let author, setSpeed, lastSpeedSet, globalSpeed, speeds;

		try {
			globalSpeed = +sessionStorage.getItem('yttwGlobalSpeed');
			overwriteStorageSetItem();
			setSpeed = function (e) {
				video = e.target;
				player = video.parentElement.parentElement;
				author = navigator.mediaSession.metadata.artist;

				if (player.className.includes('ad-showing') || !player.className.includes('unstarted-mode')) return;

				if (speeds[author]) {
					player.setPlaybackRate(speeds[author]);
					video.playbackRate = speeds[author];
				}

				else if (video.playbackRate != globalSpeed) {
					player.setPlaybackRate(globalSpeed);
					video.playbackRate = globalSpeed;
				}
			}
		}
		// User has the storage API disabled
		catch {
			setSpeed = function (e) {
				video = e.target;
				player = e.target.parentElement.parentElement;
				author = navigator.mediaSession.metadata.artist;

				if (player.className.includes('ad-showing') || !player.className.includes('unstarted-mode')) return;

				if (speeds[author]) {
					player.setPlaybackRate(speeds[author]);
					lastSpeedSet = player.getPlaybackRate();
					e.target.playbackRate = speeds[author];
				}

				else if (settings.videoSpeed) {
					player.setPlaybackRate(globalSpeed);
					e.target.playbackRate = globalSpeed;
				}

				else if (e.target.playbackRate == lastSpeedSet) {
					player.setPlaybackRate(1);
				}
			}
		}

		if (!globalSpeed) globalSpeed = settings.videoSpeed ? settings.vsSpeed ?? 1.5 : 1;
		speeds = settings.perChannelSpeeds || {};

		document.addEventListener('loadstart', setSpeed, true);

		const speedButton = document.createElement('button');

		if (settings.channelSpeedButton)  {
			ytTweaks.getMessage('set_channel_speed').then(function (strg) {
				speedButton.title = strg;
				speedButton.setAttribute('aria-label', strg);
			});
			speedButton.addEventListener('click', handleSpeedSetting);
			addPlayerControl(speedButton, '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="#fff"><path d="M12 1c1.44 0 2.87.28 4.21.83a11 11 0 0 1 3.45 2.27l-1.81 1.05A9 9 0 0 0 3 12a9 9 0 0 0 18-.00l-.01-.44a8.99 8.99 0 0 0-.14-1.20l1.81-1.05A11.00 11.00 0 0 1 10.51 22.9 11 11 0 0 1 12 1Zm7.08 6.25-7.96 3.25a1.74 1.74 0 1 0 1.73 2.99l6.8-5.26a.57.57 0 0 0-.56-.98Z"/></svg>', settings.hideChannelSpeedButton);
		}

		function handleSpeedSetting(e) {
			let speed = +prompt(author, speeds[author] || '')?.replace(',', '.');
			if (isNaN(speed)) return;
			if (speed) {
				player.setPlaybackRate(speed);
				video.playbackRate = speed;
				speeds[author] = speed;
			} else {
				player.setPlaybackRate(globalSpeed);
				video.playbackRate = globalSpeed;
				delete speeds[author];
			}

			document.dispatchEvent(new CustomEvent('yttwSaveSetting', {
				detail: {
					perChannelSpeeds: speeds
				}
			}));
		}

		if (settings.setChannelSpeedHotkey) {
			ytTweaks.getHotkeys()[settings.setChannelSpeedHotkey] = handleSpeedSetting;
		}

		ytTweaks.videoSpeed = {
			storageChanged() {
				document.removeEventListener('loadstart', setSpeed, true);
				speedButton.removeEventListener('click', handleSpeedSetting);
				speedButton.remove();
				delete ytTweaks.videoSpeed;
			},
			handleManuallySetSpeed(arg) {
				if (arg[0] == 'yt-player-playback-rate') {
					globalSpeed = +JSON.parse(arg[1]).data;
					sessionStorage.setItem('yttwGlobalSpeed', globalSpeed);
				}
			}
		};
	}

	if (settings.toggleVolBoost || settings.toggleVolBoostHotkey || settings.autoVolumeBoost) {
		const level = settings.boostingLevel ?? 2;

		if (settings.autoVolumeBoost) document.addEventListener('loadstart', autoEnableVolBoost, true);

		if (settings.toggleVolBoostHotkey) {
			ytTweaks.getHotkeys()[settings.toggleVolBoostHotkey] = toggleVolBoost;
		}

		if (settings.toggleVolBoost) {
			document.addEventListener('contextmenu', toggleVolBoost, true);
		}

		function toggleVolBoost(e) {
			if (e && !e.target.closest(':is([class*="mute"], [class*="Mute"], mute')) return;
			getPlayerAndVideo();
			if (!video?.clientWidth) return;
			e?.stopImmediatePropagation();
			e?.preventDefault();

			setupVolumeBoost();

			if (video.boosterGainNode.gain.value == level) {
				video.boosterGainNode.gain.value = 1;
				showFeedback(player.getVolume());
				autoEnableVolBoost.canRun = false;

			} else {
				video.boosterGainNode.gain.value = level;
				showFeedback(player.getVolume() * level);
				autoEnableVolBoost.canRun = true;
			}
		}

		function autoEnableVolBoost(e) {
			if (autoEnableVolBoost.canRun == false) return;

			video = e.target;
			setupVolumeBoost();
			video.boosterGainNode.gain.value = level;
		}

		function setupVolumeBoost() {
			if (!video.boosterGainNode) {
				if (!video.audioCtx) {
					video.audioCtx = new AudioContext();
					video.mediaSource = video.audioCtx.createMediaElementSource(video);
				}

				const gainNode = video.audioCtx.createGain();
				video.mediaSource.connect(gainNode);
				gainNode.connect(video.audioCtx.destination);
				video.boosterGainNode = gainNode;
			}
		}

		ytTweaks.volumeBoost = {
			storageChanged() {
				document.removeEventListener('loadstart', autoEnableVolBoost, true);
				document.removeEventListener('contextmenu', toggleVolBoost, true);

				for (const video of document.querySelectorAll('video')) {
					if (video.boosterGainNode) video.boosterGainNode.gain.value = 1;
				}
			}
		};
	}

	if (settings.monoAudioButton || settings.toggleMonoAudioHotkey) {
		const offIcon = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:svg="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 20.867935 20.867937" version="1.1" id="svg1" xml:space="preserve" fill="#000000"><text xml:space="preserve" style="font-style:normal;font-variant:normal;font-weight:normal;font-stretch:normal;font-size:13.2507px;font-family:Corbel;-inkscape-font-specification:Corbel;text-align:start;writing-mode:lr-tb;direction:ltr;text-anchor:start;fill:#ffffff;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-dasharray:none;stroke-opacity:1" x="4.7291713" y="15.029335" id="text10" transform="scale(1.025579,0.97505897)"><tspan id="tspan10" style="font-style:normal;font-variant:normal;font-weight:normal;font-stretch:normal;font-family:Corbel;-inkscape-font-specification:Corbel;fill:#ffffff;fill-opacity:1;stroke:#ffffff;stroke-width:0.3;stroke-dasharray:none;stroke-opacity:1" x="4.7291713" y="15.029335">M</tspan></text><ellipse style="fill:none;fill-opacity:1;stroke:#ffffff;stroke-width:1.51524;stroke-dasharray:none;stroke-opacity:1" id="path11" cx="10.433968" cy="10.433969" rx="9.6763477" ry="9.6763487"/></svg>';
		const onIcon = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:svg="http://www.w3.org/2000/svg" fill="#000000" width="24" height="24" viewBox="0 0 20.867935 20.867937" version="1.1" id="svg1" xml:space="preserve"><path id="path12" d="M 10.433613,0 C 4.6800652,-2.6162365e-7 -2.6162359e-7,4.6800648 0,10.433613 c 4.162193e-7,5.753548 4.6800657,10.433556 10.433613,10.433555 5.753547,0 10.433555,-4.680008 10.433555,-10.433555 C 20.867169,4.6800653 16.18716,4.1621939e-7 10.433613,0 Z M 5.5925976,5.8484765 h 2.2014258 l 2.1893555,5.0009765 c 0.1369871,0.313539 0.2989421,0.742203 0.4507031,1.125469 0.153863,-0.389105 0.330122,-0.856994 0.450703,-1.125469 l 2.189356,-5.0009765 h 2.199375 v 9.1715625 h -1.85086 v -4.446797 c 0,-0.377428 0.02656,-0.8583215 0.03609,-1.2721288 -0.0602,0.1390175 -0.127429,0.3244704 -0.186328,0.4551563 v 0.00193 L 10.938867,15.020098 H 9.9292968 L 7.5936914,9.7563281 h 0.00199 C 7.5328118,9.6154312 7.4702406,9.4431128 7.4074218,9.2973632 c 0.00964,0.4169571 0.036035,0.8891648 0.036035,1.2759378 v 4.446797 H 5.5925976 Z" style="fill:#ffffff"/></svg>';
		const button = document.createElement('button');

		if (settings.autoMono) document.addEventListener('loadstart', autoEnableMono, true);

		if (settings.monoAudioButton) {
			button.role = 'switch';
			button.addEventListener('click', toggleMonoAudio);
			ytTweaks.getMessage('toggle_mono_audio').then(function (strg) {
				button.title = strg;
				button.setAttribute('aria-label', strg);
			});
			addPlayerControl(button, settings.autoMono ? onIcon : offIcon, settings.hideMonoAudioButton);
		}

		if (settings.toggleMonoAudioHotkey) {
			ytTweaks.getHotkeys()[settings.toggleMonoAudioHotkey] = toggleMonoAudio;
		}

		function toggleMonoAudio(e) {
			getPlayerAndVideo();
			if (!video?.clientWidth) return;

			setupMonoAudio();
			const isMonoOn = video.audioCtx.destination.channelCount == 1;

			video.audioCtx.destination.channelCount = isMonoOn ? video.audioCtx.destination.maxChannelCount : 1;
			if (!e) showFeedback('', isMonoOn ? offIcon : onIcon);
			button.innerHTML = isMonoOn ? offIcon : onIcon;
			button.setAttribute('aria-checked', isMonoOn ? false : true);
			autoEnableMono.canRun = isMonoOn ? false : true;
		}

		function autoEnableMono(e) {
			if (autoEnableMono.canRun == false) return;

			video = e.target;
			setupMonoAudio();
			video.audioCtx.destination.channelCount = 1;
			button.setAttribute('aria-checked', true);
		}

		function setupMonoAudio() {
			if (!video.audioCtx) {
				video.audioCtx = new AudioContext();
				video.mediaSource = video.audioCtx.createMediaElementSource(video);
				video.mediaSource.connect(video.audioCtx.destination);
			}
		}

		ytTweaks.monoAudio = {
			storageChanged() {
				document.removeEventListener('loadstart', autoEnableMono, true);
				button.removeEventListener('click', toggleMonoAudio);
				button.remove();

				for (const video of document.querySelectorAll('video')) {
					if (video.audioCtx) video.audioCtx.destination.channelCount = video.audioCtx.destination.maxChannelCount;
				}
			}
		};
	}

	if (settings.autoFullscreen && window === window.top) {
		let videoId = ytTweaks.autoFullscreen?.videoId;
		let entered = ytTweaks.autoFullscreen?.entered ?? false;
		let pending = false;
		let active = true;

		function getVideoId() {
			return location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
		}

		function updateVideoId() {
			const id = getVideoId();
			if (id !== videoId) {
				videoId = id;
				entered = false;
			}
			return id;
		}

		function getFullscreenElement() {
			return document.fullscreenElement || document.mozFullScreenElement || document.webkitFullscreenElement;
		}

		function handleFullscreenChange() {
			const id = updateVideoId();
			const player = document.getElementById('movie_player');
			if (id && player && getFullscreenElement() === player) entered = true;
		}

		async function autoFullscreen(e) {
			const id = updateVideoId();
			if (!active || !id || entered || pending || document.hidden) return;

			const player = document.getElementById('movie_player');
			const video = player?.querySelector('video');
			if (!player || !video || video.paused) return;
			if (e?.type === 'play' || e?.type === 'playing') {
				if (e.target !== video) return;
			}

			// Retry only on real interactions with the player, not unrelated page clicks.
			if (e?.type === 'click' || e?.type === 'keydown') {
				if (!e.isTrusted || !player.contains(e.target)) return;
				if (e.target.closest?.('.ytp-fullscreen-button, input, textarea, [contenteditable]')) return;
				if (e.type === 'keydown' && (e.repeat || ['Escape', 'F11', 'f', 'F'].includes(e.key))) return;
			}

			const fullscreenElement = getFullscreenElement();
			if (fullscreenElement === player || player.classList.contains('ytp-fullscreen')) {
				entered = true;
				return;
			}
			if (fullscreenElement) return;

			const requestFullscreen = player.requestFullscreen || player.mozRequestFullScreen || player.webkitRequestFullscreen;
			if (typeof requestFullscreen !== 'function') return;

			pending = true;
			try {
				await requestFullscreen.call(player);
				if (active && getVideoId() === id && getFullscreenElement() === player) entered = true;
			} catch {
				// Browsers can reject requests without transient user activation.
				// Leave the video unlocked so another playback or gesture can retry.
			} finally {
				pending = false;
			}
		}

		const events = ['play', 'playing', 'yt-navigate-finish', 'click', 'keydown'];
		const fullscreenEvents = ['fullscreenchange', 'mozfullscreenchange', 'webkitfullscreenchange'];
		for (const event of events) document.addEventListener(event, autoFullscreen, true);
		for (const event of fullscreenEvents) document.addEventListener(event, handleFullscreenChange, true);

		ytTweaks.autoFullscreen = {
			get videoId() { return videoId; },
			get entered() { return entered; },
			storageChanged() {
				active = false;
				for (const event of events) document.removeEventListener(event, autoFullscreen, true);
				for (const event of fullscreenEvents) document.removeEventListener(event, handleFullscreenChange, true);
			}
		};

		autoFullscreen();
	} else {
		delete ytTweaks.autoFullscreen;
	}

	if (settings.autoTheaterMode) {
		document.addEventListener('yt-navigate-finish', function(e) {
			e.target.dispatch({type:'SET_IS_THEATER_MODE', payload:{isTheaterMode:true}});
			document.dispatchEvent(new CustomEvent('yt-set-theater-mode-enabled', {detail:{enabled:true}}));
		}, {once: true});
	}

	if (settings.fullscreenTheaterMode) {
		const videoHeight = settings.ftmHeight ?? 100;
		const autoHideHeader = settings.ftmAutoHideHeader != false;

		ytTweaks.sheet.textContent += `
		ytd-watch-flexy[theater]:not([fullscreen]) #full-bleed-container.ytd-watch-flexy {
		  max-height: initial !important;
		  min-height: initial !important;
		  height: ${autoHideHeader ? videoHeight + 'vh' : `calc(${videoHeight}vh - var(--ytd-toolbar-height))`} !important;
		  ${autoHideHeader ? 'margin-top: calc(0px - var(--ytd-toolbar-height));' : ''}
		}
	
		#player.skeleton.theater {
		  max-height: initial !important;
		  min-height: initial !important;
		  height: ${autoHideHeader ? videoHeight + 'vh' : `calc(${videoHeight}vh - var(--ytd-toolbar-height))`} !important;
		  margin-top: ${autoHideHeader ? '0px' : 'var(--ytd-toolbar-height)'}
		}
	  
		${autoHideHeader ? `
		ytd-watch-flexy[fixed-panels] #chat.ytd-watch-flexy {
		  top: 0;
		}
	
		#masthead[is-watch-page][theater]:not([fullscreen]) {
		  position: absolute;
		  transform: translateY(calc(0px - var(--ytd-toolbar-height)));
		  padding-bottom: 20px;
		  transition: transform 0.3s ease, padding 0.3s ease;
		}
	  
		#masthead[is-watch-page][theater]:not([fullscreen]):is(:hover, :focus-within) {
		  transform: initial;
		  padding-bottom: 0;
		}` : ''}
		`;
	}

	if (settings.videoRemTime) {
		let listener, timeoutId, updateTimeLeft, span, currTimeChanged, main;

		if (settings.whereToShowTime == 'tabTitle') {
			main = function () {
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'timeupdate', updateTimeLeft, true);
			};

			document.addEventListener('loadstart', handler, true);

			if (settings.timeFormat == 'left%') {
				updateTimeLeft = function (e) {
					if (e.target.currentTime) document.title = `${Math.floor(100 / (e.target.duration / e.target.playbackRate) * (e.target.duration - e.target.currentTime) / e.target.playbackRate)}% • ${navigator.mediaSession.metadata.title}`;
				};
			} else if (settings.timeFormat == 'left+left%') {
				updateTimeLeft = function (e) {
					const totalSecLeft = (e.target.duration - e.target.currentTime) / e.target.playbackRate || 0;
					if (e.target.currentTime) document.title = `${formatSecToDDHHMMSS(totalSecLeft)} (${Math.floor(100 / (e.target.duration / e.target.playbackRate) * totalSecLeft)}%) • ${navigator.mediaSession.metadata.title}`;
				};
			} else {
				updateTimeLeft = function (e) {
					if (e.target.currentTime) document.title = `${formatSecToDDHHMMSS((e.target.duration - e.target.currentTime) / e.target.playbackRate)} • ${navigator.mediaSession.metadata.title}`;
				};
			}
		} else {
			main = function () {
				span = document.createElement('span');
				span.style = 'color: #ddd';
				span.classList.add('yttw-rem-time');

				const cTime = mainPlayer.querySelector('.ytp-chrome-bottom .ytp-time-current');

				currTimeChanged.observe(cTime, {
					childList: true
				});

				cTime.parentElement.appendChild(span);
			}

			document.addEventListener('loadstart', handler, true);

			currTimeChanged = new MutationObserver(handleCurrTimeChange);

			function handleCurrTimeChange() {
				if (!listener) {
					HTMLElement.prototype.addEventListener.call(mainPlayer, 'timeupdate', updateTimeLeft, true);
					listener = 1;
				}

				clearTimeout(timeoutId);
				timeoutId = setTimeout(function () {
					HTMLElement.prototype.removeEventListener.call(mainPlayer, 'timeupdate', updateTimeLeft, true);
					listener = 0;
				}, 5000);
			}

			if (settings.timeFormat == 'left%') {
				updateTimeLeft = function (e) {
					span.textContent = ` • ${Math.floor((100 / (e.target.duration / e.target.playbackRate) || 0) * (e.target.duration - e.target.currentTime) / e.target.playbackRate || 0)}%`;
				};
			} else if (settings.timeFormat == 'left+left%') {
				updateTimeLeft = function (e) {
					const totalSecLeft = (e.target.duration - e.target.currentTime) / e.target.playbackRate || 0;
					span.textContent = ` • ${formatSecToDDHHMMSS(totalSecLeft)} (${Math.floor((100 / (e.target.duration / e.target.playbackRate) || 0) * totalSecLeft)}%)`;
				};
			} else {
				updateTimeLeft = function (e) {
					span.textContent = ` • ${formatSecToDDHHMMSS((e.target.duration - e.target.currentTime) / e.target.playbackRate || 0)}`;
				};
			}

			ytTweaks.sheet.textContent += `
			.ytp-live .yttw-rem-time {
			  display: none;
			}
			`;
		}

		function handler() {
			if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
				document.removeEventListener('loadstart', handler, true);
				main();
			}
		}

		ytTweaks.videoRemTime = {
			storageChanged() {
				document.removeEventListener('loadstart', handler, true);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'timeupdate', updateTimeLeft, true);
				span?.remove();
				currTimeChanged?.disconnect();
			}
		};
	}

	if (settings.alwaysShowProgBar) {
		const isPinned = settings.keepProgBarAtBottom ? '#movie_player' : '#movie_player:is(.ytp-autohide, .yttw-no-controls)';

		ytTweaks.sheet.textContent += `
		#movie_player.ytp-autohide:not(.ad-interrupting) .ytp-chrome-bottom {
		  opacity: 1 !important;
		}
	
		#movie_player:is(.ytp-autohide, .yttw-no-controls) :is(.ytp-chrome-controls, .ytp-scrubber-button) {
		  opacity: 0;
		}
	
		#movie_player:is(.ytp-autohide, .yttw-no-controls)  .ytp-progress-bar-container {
		  opacity: ${settings.progBarOpacity ?? 1};
		}
	
		${isPinned} .ytp-progress-bar-container {
		  bottom: 0px;
		}
	
		${settings.showProgBarOutsidePlayer ? `
		#movie_player,
		#ytd-player.ytd-watch-flexy {
		  overflow: initial !important;
		}
	
		ytd-watch-flexy:not([fullscreen]) ${isPinned} .ytp-progress-bar-container {
		  top: 100%;
		}
	
		#below {
		  margin-top: 12px;
		}
	
		/* Fix for video above header when 'Video focus' is enabled */
		#movie_player.ended-mode .html5-video-container {
		  overflow: hidden;
		}
		` : ''}
		
		#movie_player .ytp-progress-bar-container {
		  transition: bottom .1s cubic-bezier(.4,0,1,1);
		}
	
		#movie_player .ytp-chrome-controls {
		  transition: opacity .25s cubic-bezier(0,0,.2,1);
		}
		`;

		document.addEventListener('loadstart', main, true);
		let style;

		function main() {
			if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
				document.removeEventListener('loadstart', main, true);
				style = getComputedStyle(mainPlayer);
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'timeupdate', updateVideoData, true);
			}
		}

		function updateVideoData() {
			if (style.cursor == 'none') mainPlayer.updateVideoData();
		}

		ytTweaks.alwaysShowProgBar = {
			storageChanged() {
				document.removeEventListener('loadstart', main, true);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'timeupdate', updateVideoData, true);
			}
		};
	}

	if (settings.customProgBar) {
		const progressBar = `
		.ytp-play-progress,
		.ytProgressBarLineProgressBarPlayed
		`;

		const scrubber = `
		.ytp-scrubber-button,
		.ytProgressBarPlayheadProgressBarPlayheadDot
		`;

		switch (settings.customProgBar) {
			case 'solidColor':
				ytTweaks.sheet.textContent += `
				${progressBar},
				${scrubber} {
				  background: ${settings.progBarColor || 'hsl(204, 100%, 50%)'} !important;
				}
				`;
				break;
			case 'nyanCat':
				ytTweaks.sheet.textContent += `
				${progressBar} {
				  background-image: linear-gradient(to bottom, #FF0000 0%, #FF0000 16.5%, #FF9900 16.5%, #FF9900 33%, #FFFF00 33%, #FFFF00 50%, #33FF00 50%, #33FF00 66%, #0099FF 66%, #0099FF 83.5%, #6633ff 83.5%, #6633ff 100%) !important;
				}
				
				.ytp-progress-bar-container,
				.ytProgressBarLineProgressBarLine {
				  height: 12px !important;
				}
				
				${scrubber} {
				  opacity: 1 !important;
				  background: url(data:image/gif;base64,R0lGODlhIgAVAKIHAL3/9/+Zmf8zmf/MmZmZmf+Z/wAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh/wtYTVAgRGF0YVhNUDw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0UmVmPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VSZWYjIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtcE1NOk9yaWdpbmFsRG9jdW1lbnRJRD0ieG1wLmRpZDpDMkJBNjY5RTU1NEJFMzExOUM4QUM2MDAwNDQzRERBQyIgeG1wTU06RG9jdW1lbnRJRD0ieG1wLmRpZDpCREIzOEIzMzRCN0IxMUUzODhEQjgwOTYzMTgyNTE0QiIgeG1wTU06SW5zdGFuY2VJRD0ieG1wLmlpZDpCREIzOEIzMjRCN0IxMUUzODhEQjgwOTYzMTgyNTE0QiIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgQ1M2IChXaW5kb3dzKSI+IDx4bXBNTTpEZXJpdmVkRnJvbSBzdFJlZjppbnN0YW5jZUlEPSJ4bXAuaWlkOkM1QkE2NjlFNTU0QkUzMTE5QzhBQzYwMDA0NDNEREFDIiBzdFJlZjpkb2N1bWVudElEPSJ4bXAuZGlkOkMyQkE2NjlFNTU0QkUzMTE5QzhBQzYwMDA0NDNEREFDIi8+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+Af/+/fz7+vn49/b19PPy8fDv7u3s6+rp6Ofm5eTj4uHg397d3Nva2djX1tXU09LR0M/OzczLysnIx8bFxMPCwcC/vr28u7q5uLe2tbSzsrGwr66trKuqqainpqWko6KhoJ+enZybmpmYl5aVlJOSkZCPjo2Mi4qJiIeGhYSDgoGAf359fHt6eXh3dnV0c3JxcG9ubWxramloZ2ZlZGNiYWBfXl1cW1pZWFdWVVRTUlFQT05NTEtKSUhHRkVEQ0JBQD8+PTw7Ojk4NzY1NDMyMTAvLi0sKyopKCcmJSQjIiEgHx4dHBsaGRgXFhUUExIREA8ODQwLCgkIBwYFBAMCAQAAIfkECQcABwAsAAAAACIAFQAAA6J4umv+MDpG6zEj682zsRaWFWRpltoHMuJZCCRseis7xG5eDGp93bqCA7f7TFaYoIFAMMwczB5EkTzJllEUttmIGoG5bfPBjDawD7CsJC67uWcv2CRov929C/q2ZpcBbYBmLGk6W1BRY4MUDnMvJEsBAXdlknk2fCeRk2iJliAijpBlEmigjR0plKSgpKWvEUheF4tUZqZID1RHjEe8PsDBBwkAIfkECQcABwAsAAAAACIAFQAAA6B4umv+MDpG6zEj682zsRaWFWRpltoHMuJZCCRseis7xG5eDGp93TqS40XiKSYgTLBgIBAMqE/zmQSaZEzns+jQ9pC/5dQJ0VIv5KMVWxqb36opxHrNvu9ptPfGbmsBbgSAeRdydCdjXWRPchQPh1hNAQF4TpM9NnwukpRyi5chGjqJEoSOIh0plaYsZBKvsCuNjY5ptElgDyFIuj6+vwcJACH5BAkHAAcALAAAAAAiABUAAAOfeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMd8MbAiUu802flYGIhwaCAQDKpQ86nUoWqF6dP00wIby572SXE6vyMrlmhuu9GKifWaddvNQAtszXYCxgR/Zy5jYTFeXmSDiIZGdQEBd06QSBQ5e4cEkE9nnZQaG2J4F4MSLx8rkqUSZBeurhlTUqsLsi60DpZxSWBJugcJACH5BAkHAAcALAAAAAAiABUAAAOgeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMd8MbAiUu802flYGIhwaCAQDKpQ86nUoWqF6dP00wIby572SXE6vyMrlmhuu9GuifWaddvNwMkZtmY7AWMEgGcKY2ExXl5khFMVc0Z1AQF3TpJShDl8iASST2efloV5JTyJFpgOch8dgW9KZxexshGNLqgLtbW0SXFwvaJfCQAh+QQJBwAHACwAAAAAIgAVAAADoXi63P7wmUmrnVGOzbvfRsYYXGGe6MmF4kEOaSGYMwq2LizHfDGwIlLPNKGZfi6gZmggEAy2iVPZEKZqzakq+1xUFFYe90lxTsHmim6HGpvf3eR7skYJ3PC5tyystc0AboFnVXQ9XFJTZIQOYUYFTQEBeWaSVF4bbCeRk1meBJYSL3WbaReMIxQfHXh6jaYXsbEQni6oaF21ERR7l0ksvA0JACH5BAkHAAcALAAAAAAiABUAAAOeeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMfFlA4hTITEMxkIBMOuADwmhzqeM6mashTCXKw2TVKQyKuTRSx2wegnNkyJ1ozpOFiMLqcEU8BZHx6NYW8nVlZefQ1tZgQBAXJIi1eHUTRwi0lhl48QL0sogxaGDhMlUo2gh14fHhcVmnOrrxNqrU9joX21Q0IUElm7DQkAIfkECQcABwAsAAAAACIAFQAAA6J4umv+MDpG6zEj682zsRaWFWRpltoHMuJZCCRseis7xG5eDGp93bqCA7f7TFaYoIFAMMwczB5EkTzJllEUttmIGoG5bfPBjDawD7CsJC67uWcv2CRov929C/q2ZpcBbYBmLGk6W1BRY4MUDnMvJEsBAXdlknk2fCeRk2iJliAijpBlEmigjR0plKSgpKWvEUheF4tUZqZID1RHjEe8PsDBBwkAIfkECQcABwAsAAAAACIAFQAAA6B4umv+MDpG6zEj682zsRaWFWRpltoHMuJZCCRseis7xG5eDGp93TqS40XiKSYgTLBgIBAMqE/zmQSaZEzns+jQ9pC/5dQJ0VIv5KMVWxqb36opxHrNvu9ptPfGbmsBbgSAeRdydCdjXWRPchQPh1hNAQF4TpM9NnwukpRyi5chGjqJEoSOIh0plaYsZBKvsCuNjY5ptElgDyFIuj6+vwcJACH5BAkHAAcALAAAAAAiABUAAAOfeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMd8MbAiUu802flYGIhwaCAQDKpQ86nUoWqF6dP00wIby572SXE6vyMrlmhuu9GKifWaddvNQAtszXYCxgR/Zy5jYTFeXmSDiIZGdQEBd06QSBQ5e4cEkE9nnZQaG2J4F4MSLx8rkqUSZBeurhlTUqsLsi60DpZxSWBJugcJACH5BAkHAAcALAAAAAAiABUAAAOgeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMd8MbAiUu802flYGIhwaCAQDKpQ86nUoWqF6dP00wIby572SXE6vyMrlmhuu9GuifWaddvNwMkZtmY7AWMEgGcKY2ExXl5khFMVc0Z1AQF3TpJShDl8iASST2efloV5JTyJFpgOch8dgW9KZxexshGNLqgLtbW0SXFwvaJfCQAh+QQJBwAHACwAAAAAIgAVAAADoXi63P7wmUmrnVGOzbvfRsYYXGGe6MmF4kEOaSGYMwq2LizHfDGwIlLPNKGZfi6gZmggEAy2iVPZEKZqzakq+1xUFFYe90lxTsHmim6HGpvf3eR7skYJ3PC5tyystc0AboFnVXQ9XFJTZIQOYUYFTQEBeWaSVF4bbCeRk1meBJYSL3WbaReMIxQfHXh6jaYXsbEQni6oaF21ERR7l0ksvA0JACH5BAkHAAcALAAAAAAiABUAAAOeeLrc/vCZSaudUY7Nu99GxhhcYZ7oyYXiQQ5pIZgzCrYuLMfFlA4hTITEMxkIBMOuADwmhzqeM6mashTCXKw2TVKQyKuTRSx2wegnNkyJ1ozpOFiMLqcEU8BZHx6NYW8nVlZefQ1tZgQBAXJIi1eHUTRwi0lhl48QL0sogxaGDhMlUo2gh14fHhcVmnOrrxNqrU9joX21Q0IUElm7DQkAOw==) !important;
				  width: 34px !important;
				  height: 21px !important;
				  border: none !important;
				  margin-left: -17px;
				  transform: scale(0.8);
				}
				
				.ytp-load-progress {
				  background: url(data:image/gif;base64,R0lGODlhMAAMAIAAAAxBd////yH/C05FVFNDQVBFMi4wAwEAAAAh+QQECgAAACwAAAAAMAAMAAACJYSPqcvtD6MKstpLr24Z9A2GYvJ544mhXQmxoesElIyCcB3dRgEAIfkEBAoAAAAsAQACAC0ACgAAAiGEj6nLHG0enNQdWbPefOHYhSLydVhJoSYXPO04qrAmJwUAIfkEBAoAAAAsBQABACkACwAAAiGEj6nLwQ8jcC5ViW3evHt1GaE0flxpphn6BNTEqvI8dQUAIfkEBAoAAAAsAQABACoACwAAAiGEj6nLwQ+jcU5VidPNvPtvad0GfmSJeicUUECbxnK0RgUAIfkEBAoAAAAsAAAAACcADAAAAiCEj6mbwQ+ji5QGd6t+c/v2hZzYiVpXmuoKIikLm6hXAAAh+QQECgAAACwAAAAALQAMAAACI4SPqQvBD6NysloTXL480g4uX0iW1Wg21oem7ismLUy/LFwAACH5BAQKAAAALAkAAAAkAAwAAAIghI8Joe0Po0yBWTaz3g/z7UXhMX7kYmplmo0rC8cyUgAAIfkEBAoAAAAsBQAAACUACgAAAh2Ejwmh7Q+jbIFZNrPeEXPudU74IVa5kSiYqOtRAAAh+QQECgAAACwEAAAAIgAKAAACHISPELfpD6OcqTGKs4bWRp+B36YFi0mGaVmtWQEAIfkEBAoAAAAsAAAAACMACgAAAh2EjxC36Q+jnK8xirOW1kavgd+2BYtJhmnpiGtUAAAh+QQECgAAACwAAAAALgALAAACIYSPqcvtD+MKicqLn82c7e6BIhZQ5jem6oVKbfdqQLzKBQAh+QQECgAAACwCAAIALAAJAAACHQx+hsvtD2OStDplKc68r2CEm0eW5uSN6aqe1lgAADs=) !important;
				}
				`;
				break;
			case 'pacMan':
				ytTweaks.sheet.textContent += `
				${progressBar} {
				  background: #2121de !important;
				}
				
				${scrubber} {
				  opacity: 1 !important;
				  background: url("data:image/gif;base64,R0lGODlhGAAYAPAAAAAAAP//ACH/C05FVFNDQVBFMi4wAwEAAAAh/jBHSUYgY29udmVydGVkIHdpdGggaHR0cHM6Ly9lemdpZi5jb20vd2VicC10by1naWYAIfkECQoAAAAsAAAAABgAGAAAAjSEj6l74e8Yg1Aiip/MPKrOLWCWjN1lkk2KoWy1vlosB259y5++vyLfG1lYFhqsiEwql8oCACH5BAkKAAAALAAAAAAYABgAAAI1hI+pe+HvGINQIoqfzDyqzi1glozhZWoiaDVsC5Aw2s2p+t2BpXtlv9JNUjwi7DRLKpdMRAEAIfkEBQoAAAAsAAAAABgAGAAAAjKEj6l74e8Yg1Aiiq3BWfOqAV8QiiMZnqXZrd+6tS4Hs3SpwqOee72/S/2EsprxiFwUAAAh+QQFCgAAACwAAAAAGAAYAAACK4SPqcvtD1uYkc1b0cV57wx4XCSCI2ic6Kqoa4nCsRi8nv3hbErt/g/MFAAAOw==") !important;
				  height: 24px !important;
				  width: 24px !important;
				  margin-top: -40%;
				  transform: scale(1);
				}
				`;
				break;
			case 'lightSaber':
				let color = settings.progBarColor || 'hsl(204, 100%, 50%)';
				ytTweaks.sheet.textContent += `
				.ytp-progress-list,
				.ytProgressBarLineProgressBarLineRounded {
				  overflow: initial !important;
				}

				${progressBar} {
				  box-shadow: 0 0 9px 3px  ${color} !important;
				  background: #fff2f2 !important;
				}
		
				${scrubber} {
				  box-shadow: 0 0 9px 3px  ${color} !important;
				  background: #fff2f2 !important;
				}
				`;
		}
	}

	if (settings.hideControlsOnPause) {
		ytTweaks.sheet.textContent += `
        .yttw-no-controls {
          cursor: none !important;
        }

        ${settings.alwaysShowProgBar ? '' : `.yttw-no-controls .ytp-chrome-bottom,`}
        .yttw-no-controls .ytp-chrome-top,
        .yttw-no-controls .ytp-gradient-bottom,
        .yttw-no-controls .ytp-gradient-top {
          opacity: 0;
        }
  
        .yttw-no-controls .ytp-player-content {
          bottom: 12px;
        }
  
        .yttw-no-controls .caption-window.ytp-caption-window-bottom {
          margin-bottom: 0px;
        }
        `;

		let timeoutId;

		document.addEventListener('loadstart', main, true);

		function main() {
			if (mainPlayer || (mainPlayer = document.getElementById('movie_player'))) {
				document.removeEventListener('loadstart', main, true);

				mainPlayer.classList.add('yttw-no-controls');
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'mousemove', showControlsTemporarily);
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'mouseleave', hideControls);
				HTMLElement.prototype.addEventListener.call(mainPlayer, 'keyup', handleKeyup);
			}
		}

		let canRun = true;
		function showControlsTemporarily() {
			if (canRun) {
				canRun = false;
				clearTimeout(timeoutId);
				mainPlayer.classList.remove('yttw-no-controls');
				timeoutId = setTimeout(function () {
					canRun = true;
					timeoutId = setTimeout(function () {
						mainPlayer.classList.add('yttw-no-controls');
					}, 2000);
				}, 1000);
			};
		}

		function hideControls() {
			canRun = true;
			mainPlayer.classList.add('yttw-no-controls');
		}

		function handleKeyup(e) {
			if (!e.target.attributes.title) return;

			else if ('Tab, Enter, Space'.includes(e.code) || e.code.includes('Arrow') && e.target.matches('.ytp-volume-panel')) {
				showControlsTemporarily();
			}
		}

		ytTweaks.hideControlsOnPause = {
			storageChanged() {
				document.removeEventListener('loadstart', main, true);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'mousemove', showControlsTemporarily);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'mouseleave', hideControls);
				HTMLElement.prototype.removeEventListener.call(mainPlayer, 'keyup', handleKeyup);
				mainPlayer?.classList.remove('yttw-no-controls');
			}
		};
	}

	if (settings.hideEndCards) ytTweaks.sheet.textContent += `
    ${settings.hideEndCards == 'hide' ? '' : '.ytp-autohide'} .ytp-ce-element.ytp-ce-element-show {
	  display: none;
    }
    `;

	if (settings.increaseQualityHotkey || settings.decreaseQualityHotkey || settings.highestQualityHotkey || settings.lowestQualityHotkey) {
		const qualities = {
			auto: 0,
			tiny: 1,
			small: 2,
			medium: 3,
			large: 4,
			hd720: 5,
			hd1080: 6,
			hd1440: 7,
			hd2160: 8,
			highres: 9
		}

		const qualities2 = [
			['auto', 'Auto'],
			['tiny', '144p'],
			['small', '240p'],
			['medium', '360p'],
			['large', '480p'],
			['hd720', '720p'],
			['hd1080', '1080p (HD)'],
			['hd1440', '1440p (HD)'],
			['hd2160', '2160p (4K)'],
			['highres', '4320p (8K)']
		]

		if (settings.increaseQualityHotkey) {
			ytTweaks.getHotkeys()[settings.increaseQualityHotkey] = function () {
				getPlayerAndVideo();

				const currQuality = player.getPlaybackQuality();
				const newQuality = getNewQuality(currQuality, qualities2[qualities[currQuality] + 1][0], player.getAvailableQualityLevels(), 'nextHigher');
				setQuality(newQuality);
			};
		}

		if (settings.decreaseQualityHotkey) {
			ytTweaks.getHotkeys()[settings.decreaseQualityHotkey] = function () {
				getPlayerAndVideo();

				const currQuality = player.getPlaybackQuality();
				const newQuality = getNewQuality(currQuality, qualities2[qualities[currQuality] - 1][0], player.getAvailableQualityLevels(), 'nextLower');
				setQuality(newQuality);
			};
		}

		if (settings.highestQualityHotkey) {
			ytTweaks.getHotkeys()[settings.highestQualityHotkey] = function () {
				getPlayerAndVideo();
				setQuality(player.getAvailableQualityLevels()[0]);
			};
		}

		if (settings.lowestQualityHotkey) {
			ytTweaks.getHotkeys()[settings.lowestQualityHotkey] = function () {
				getPlayerAndVideo();
				setQuality(player.getAvailableQualityLevels()[player.getAvailableQualityLevels().length - 2]);
			};
		}

		function getNewQuality(currQuality, quality, availableQualities, fallback) {
			if (qualities[quality] == undefined) {
				return currQuality;
			}

			if (availableQualities.includes(quality)) {
				return quality;
			}

			else if (qualities[quality] > qualities[availableQualities[0]]) {
				return availableQualities[0];
			}

			else if (qualities[quality] < qualities[availableQualities[availableQualities.length - 1]]) {
				return availableQualities[availableQualities.length - 1];
			}

			else {
				if (fallback == 'nextHigher') {
					for (let i = qualities[quality] + 1; i >= 0; i++) {
						if (availableQualities.includes(qualities2[i][0])) {
							quality = qualities2[i][0];
							break;
						}
					}
				} else {
					for (let i = qualities[quality] - 1; i >= 0; i--) {
						if (availableQualities.includes(qualities2[i][0])) {
							quality = qualities2[i][0];
							break;
						}
					}
				}

				return quality;
			}
		}

		function setQuality(quality) {
			player.setPlaybackQualityRange(quality);
			showFeedback(qualities2[qualities[quality]][1]);
		}
	}

	if (settings.increaseVolHotkeys || settings.decreaseVolHotkeys) {
		if (settings.increaseVolHotkeys) {
			for (const p in settings.increaseVolHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					getPlayerAndVideo();
					setVolume(player.getVolume() + settings.increaseVolHotkeys[p]);
				};
			}
		}

		if (settings.decreaseVolHotkeys) {
			for (const p in settings.decreaseVolHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					getPlayerAndVideo();
					setVolume(player.getVolume() - settings.decreaseVolHotkeys[p]);
				};
			}
		}

		function setVolume(vol) {
			if (vol < 0) vol = 0;
			else if (vol > 100) vol = 100;

			player.setVolume(vol);
			showFeedback(vol, video.muted ? '<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" fill="#fff"><path d="M11.60 2.08L11.48 2.14L3.91 6.68C3.02 7.21 2.28 7.97 1.77 8.87C1.26 9.77 1.00 10.79 1 11.83V12.16L1.01 12.56C1.07 13.52 1.37 14.46 1.87 15.29C2.38 16.12 3.08 16.81 3.91 17.31L11.48 21.85C11.63 21.94 11.80 21.99 11.98 21.99C12.16 22.00 12.33 21.95 12.49 21.87C12.64 21.78 12.77 21.65 12.86 21.50C12.95 21.35 13 21.17 13 21V3C12.99 2.83 12.95 2.67 12.87 2.52C12.80 2.37 12.68 2.25 12.54 2.16C12.41 2.07 12.25 2.01 12.08 2.00C11.92 1.98 11.75 2.01 11.60 2.08ZM4.94 8.4V8.40L11 4.76V19.23L4.94 15.6C4.38 15.26 3.92 14.80 3.58 14.25C3.24 13.70 3.05 13.07 3.00 12.43L3 12.17V11.83C2.99 11.14 3.17 10.46 3.51 9.86C3.85 9.25 4.34 8.75 4.94 8.4ZM21.29 8.29L19 10.58L16.70 8.29L16.63 8.22C16.43 8.07 16.19 7.99 15.95 8.00C15.70 8.01 15.47 8.12 15.29 8.29C15.12 8.47 15.01 8.70 15.00 8.95C14.99 9.19 15.07 9.43 15.22 9.63L15.29 9.70L17.58 12L15.29 14.29C15.19 14.38 15.12 14.49 15.06 14.61C15.01 14.73 14.98 14.87 14.98 15.00C14.98 15.13 15.01 15.26 15.06 15.39C15.11 15.51 15.18 15.62 15.28 15.71C15.37 15.81 15.48 15.88 15.60 15.93C15.73 15.98 15.86 16.01 15.99 16.01C16.12 16.01 16.26 15.98 16.38 15.93C16.50 15.87 16.61 15.80 16.70 15.70L19 13.41L21.29 15.70L21.36 15.77C21.56 15.93 21.80 16.01 22.05 15.99C22.29 15.98 22.53 15.88 22.70 15.70C22.88 15.53 22.98 15.29 22.99 15.05C23.00 14.80 22.93 14.56 22.77 14.36L22.70 14.29L20.41 12L22.70 9.70C22.80 9.61 22.87 9.50 22.93 9.38C22.98 9.26 23.01 9.12 23.01 8.99C23.01 8.86 22.98 8.73 22.93 8.60C22.88 8.48 22.81 8.37 22.71 8.28C22.62 8.18 22.51 8.11 22.39 8.06C22.26 8.01 22.13 7.98 22.00 7.98C21.87 7.98 21.73 8.01 21.61 8.06C21.49 8.12 21.38 8.19 21.29 8.29Z"/></svg>' : '');

			try {
				localStorage.setItem('yt-player-volume', JSON.stringify({
					data: `{\"volume\":${player.getVolume()},\"muted\":${video.muted}}`,
					expiration: Date.now() + 2592E3 * 1E3,
					creation: Date.now()
				}))
				sessionStorage.setItem('yt-player-volume', JSON.stringify({
					data: `{\"volume\":${player.getVolume()},\"muted\":${video.muted}}`,
					creation: Date.now()
				}))
			} catch { }
		}
	}

	if (settings.undoSeekHotkey) {
		let undoStack, redoStack, currPage;

		const ogDescriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
		Object.defineProperty(HTMLVideoElement.prototype, 'currentTime', {
			set: function (value) {
				video = this;
				clearStacks();

				undoStack.unshift(this.currentTime);
				ogDescriptor.set.call(this, value);
			},
			get: ogDescriptor.get,
			configurable: true
		});

		ytTweaks.getHotkeys()[settings.undoSeekHotkey] = function () {
			clearStacks();
			if (!undoStack.length) return;

			redoStack.unshift(video.currentTime);
			ogDescriptor.set.call(video, undoStack[0]);
			undoStack.shift();
		};

		if (settings.redoSeekHotkey) ytTweaks.getHotkeys()[settings.redoSeekHotkey] = function () {
			clearStacks();
			if (!redoStack.length) return;

			video.currentTime = redoStack[0];
			redoStack.shift();
		};

		function clearStacks() {
			if (currPage != location.href) {
				undoStack = [];
				redoStack = [];
				currPage = location.href;
			}
		}
	}

	if (settings.numbersThenEnter || settings.numbersThenArrowKey || settings.numbersThenShift) {
		ytTweaks.listenForHotkeys();

		let timeoutId;
		let num = '';

		function main(e) {
			getPlayerAndVideo();
			if (!video?.clientWidth) return;

			if (e.key != ' ' && !isNaN(e.key)) {
				e.stopImmediatePropagation();
				timeout();

				num += e.key;
				showFeedback(num, '', 2000);
			}

			if (!num) return;

			else if (settings.numbersThenEnter && e.key == 'Enter') {
				showFeedback(formatSecToDDHHMMSS(convertToSeconds(num)) + ' (' + (convertToSeconds(num) - video.currentTime > 0 ? '+' : '-') + formatSecToDDHHMMSS(Math.abs(convertToSeconds(num) - video.currentTime)) + ')');
				seek(e, convertToSeconds(num));
			}

			else if (settings.numbersThenArrowKey && (e.key == 'ArrowRight' || e.key == 'ArrowLeft')) {
				showFeedback((e.key == 'ArrowRight' ? '+' : '-') + formatSecToDDHHMMSS(convertToSeconds(num)));
				seek(e, video.currentTime + (e.key == 'ArrowRight' ? convertToSeconds(num) : -convertToSeconds(num)));
			}

			else if (settings.numbersThenShift && e.key == 'Shift') {
				let formattedRate;
				if (num[0] == '0') formattedRate = +num.replace('0', '0.');
				else formattedRate = +num >= 100 ? +num / 100 : +num;

				if (formattedRate > 16) formattedRate = 16;
				else if (formattedRate < 0.08) formattedRate = 1;

				player.setPlaybackRate(formattedRate);
				video.playbackRate = formattedRate;
				showFeedback(formattedRate + 'x');
				num = '';

				try {
					sessionStorage.setItem('yt-player-playback-rate', JSON.stringify({
						data: formattedRate + '',
						creation: Date.now()
					}))
				} catch { }
			}

			else if (e.key == 'Backspace') {
				timeout();
				num = num.slice(0, -1);
				showFeedback(num, '', 2000);
			}

			return true;
		}

		function timeout() {
			clearTimeout(timeoutId);
			timeoutId = setTimeout(function () {
				num = '';
			}, 2000);
		}

		function seek(e, sec) {
			e.stopImmediatePropagation();
			e.preventDefault();

			video.currentTime = sec;
			player.wakeUpControls();
			num = '';
		}

		function convertToSeconds(strg) {
			const arr = strg.split('').reverse().join('').match(/\d\d|\d/g);
			let sec = 0;

			if (arr[3]) sec = +arr[3].split('').reverse().join('') * 86400;
			if (arr[2]) sec += +arr[2].split('').reverse().join('') * 3600;
			if (arr[1]) sec += +arr[1].split('').reverse().join('') * 60;
			sec += +arr[0].split('').reverse().join('');

			return sec;
		}

		ytTweaks.numbersThenKey = {
			main: main,
			storageChanged() {
				delete ytTweaks.numbersThenKey;
			}
		};
	}

	if (settings.toggleLoopHotkey) {
		const loopOnIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="none"><path d="M3.5 13L3.29592 12.0476C2.62895 8.93509 5.00172 6 8.18494 6H19M19 6L16 9M19 6L16 3M20.5 11L20.7041 11.9524C21.3711 15.0649 18.9983 18 15.8151 18H5M5 18L8 15M5 18L8 21" stroke="#4fff75" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
		const loopOffIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="none"><path d="M3.5 13L3.29592 12.0476C2.62895 8.93509 5.00172 6 8.18494 6H19M19 6L16 9M19 6L16 3M20.5 11L20.7041 11.9524C21.3711 15.0649 18.9983 18 15.8151 18H5M5 18L8 15M5 18L8 21" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

		ytTweaks.getHotkeys()[settings.toggleLoopHotkey] = function () {
			getPlayerAndVideo();
			video.loop = !video.loop;
			showFeedback('', video.loop ? loopOnIcon : loopOffIcon);
		};
	}

	if (settings.zoomInButton || settings.zoomOutButton || settings.zoomInHotkeys || settings.zoomOutHotkeys) {
		const zoomInButton = document.createElement('button');
		const zoomOutButton = document.createElement('button');
		const cancelZoomButton = document.createElement('button');

		if (settings.zoomOutButton) {
			ytTweaks.getMessage('zoom_out').then(function (strg) {
				zoomOutButton.title = strg;
				zoomOutButton.setAttribute('aria-label', strg);
			});
			zoomOutButton.addEventListener('click', function() {
				zoomBy(-(settings.zoomOutButtonStepSize ?? 0.5));
			});
			addPlayerControl(zoomOutButton, '<svg xmlns="http://www.w3.org/2000/svg" stroke-width="0.5" stroke="#fff" fill="#fff" width="24px" height="24px" viewBox="0 0 32 32" id="icon"><rect x="8" y="12" width="10" height="2"/><path d="M21.4479,20A10.856,10.856,0,0,0,24,13,11,11,0,1,0,13,24a10.856,10.856,0,0,0,7-2.5521L27.5859,29,29,27.5859ZM13,22a9,9,0,1,1,9-9A9.01,9.01,0,0,1,13,22Z" transform="translate(0)"/></svg>', settings.hideZoomOutButton);
		}

		if (settings.cancelZoomButton) {
			ytTweaks.getMessage('cancel_zoom').then(function (strg) {
				cancelZoomButton.title = strg;
				cancelZoomButton.setAttribute('aria-label', strg);
			});
			cancelZoomButton.addEventListener('click', function() {
				zoomBy(-99);
			});
			addPlayerControl(cancelZoomButton, '<svg xmlns="http://www.w3.org/2000/svg" stroke-width="0.5" stroke="#fff" fill="#fff" width="24px" height="24px" viewBox="0 0 32 32" id="icon"><path d="M22.4478,21A10.855,10.855,0,0,0,25,14,10.99,10.99,0,0,0,6,6.4658V2H4v8h8V8H7.332a8.9768,8.9768,0,1,1-2.1,8H3.1912A11.0118,11.0118,0,0,0,14,25a10.855,10.855,0,0,0,7-2.5522L28.5859,30,30,28.5859Z"/></svg>', settings.hideCancelZoomButton);
		}

		if (settings.zoomInButton) {
			ytTweaks.getMessage('zoom_in').then(function (strg) {
				zoomInButton.title = strg;
				zoomInButton.setAttribute('aria-label', strg);
			});
			zoomInButton.addEventListener('click', function() {
				zoomBy(settings.zoomInButtonStepSize ?? 0.5);
			});
			addPlayerControl(zoomInButton, '<svg xmlns="http://www.w3.org/2000/svg" stroke-width="0.5" stroke="#fff" fill="#fff" width="24px" height="24px" viewBox="0 0 32 32" id="icon"><polygon points="18 12 14 12 14 8 12 8 12 12 8 12 8 14 12 14 12 18 14 18 14 14 18 14 18 12"/><path d="M21.4479,20A10.856,10.856,0,0,0,24,13,11,11,0,1,0,13,24a10.856,10.856,0,0,0,7-2.5521L27.5859,29,29,27.5859ZM13,22a9,9,0,1,1,9-9A9.01,9.01,0,0,1,13,22Z"/></svg>', settings.hideZoomInButton);
		}
		
		if (settings.zoomInHotkeys) {
			for (const p in settings.zoomInHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					zoomBy(settings.zoomInHotkeys[p]);
				};
			}
		}

		if (settings.zoomOutHotkeys) {
			for (const p in settings.zoomOutHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					zoomBy(-settings.zoomOutHotkeys[p]);
				};
			}
		}

		function zoomBy(num) {
			getPlayerAndVideo();

			const scale = Math.max(videoZoom.getScale() + num, 1);
			const translate = videoZoom.getTranslate();

			videoZoom.set(scale, { x: Math.abs(translate.x) + (0.5 * video.clientWidth), y: Math.abs(translate.y) + (0.5 * video.clientHeight) });
		}

		ytTweaks.videoZoom = {
			storageChanged() {
				zoomInButton.remove();
				zoomOutButton.remove();
				cancelZoomButton.remove();
			}
		}
	}

	if (settings.moveZoomedAreaRightHotkeys || settings.moveZoomedAreaLeftHotkeys || settings.moveZoomedAreaUpHotkeys || settings.moveZoomedAreaDownHotkeys) {
		if (settings.moveZoomedAreaRightHotkeys) {
			for (const p in settings.moveZoomedAreaRightHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					moveBy(-settings.moveZoomedAreaRightHotkeys[p], true);
				};
			}
		}

		if (settings.moveZoomedAreaLeftHotkeys) {
			for (const p in settings.moveZoomedAreaLeftHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					moveBy(settings.moveZoomedAreaLeftHotkeys[p], true);
				};
			}
		}

		if (settings.moveZoomedAreaUpHotkeys) {
			for (const p in settings.moveZoomedAreaUpHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					moveBy(settings.moveZoomedAreaUpHotkeys[p]);
				};
			}
		}

		if (settings.moveZoomedAreaDownHotkeys) {
			for (const p in settings.moveZoomedAreaDownHotkeys) {
				ytTweaks.getHotkeys()[p] = function () {
					moveBy(-settings.moveZoomedAreaDownHotkeys[p]);
				};
			}
		}

		function moveBy(px, xAxis) {
			getPlayerAndVideo();

			const translate = videoZoom.getTranslate();

			xAxis ? translate.x += px : translate.y += px;
			videoZoom.correctPosition(videoZoom.getScale(), translate);

			video.style.translate = `${translate.x / video.clientWidth * 100}% ${translate.y / video.clientHeight * 100}%`;
		}
	}

	if (settings.flipHorizontallyButton || settings.flipVerticallyButton || settings.flipHorizontallyHotkey || settings.flipVerticallyHotkey) {
		const flipHorIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="none"><path d="M11 3L11 21" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path fill-rule="evenodd" clip-rule="evenodd" d="M20 8.2L20 8.16146C20 7.63431 20 7.17955 19.9694 6.80497C19.9371 6.40963 19.8658 6.01641 19.673 5.63803C19.3854 5.07354 18.9265 4.6146 18.362 4.32698C17.9836 4.13419 17.5904 4.06287 17.195 4.03057C16.8205 3.99997 16.3657 3.99998 15.8385 4L15.8 4L14 4L14 6L15.8 6C16.3766 6 16.7488 6.00078 17.0322 6.02393C17.3038 6.04612 17.4045 6.0838 17.454 6.10899C17.6422 6.20487 17.7951 6.35785 17.891 6.54601C17.9162 6.59545 17.9539 6.69617 17.9761 6.96784C17.9992 7.25117 18 7.62345 18 8.2L18 15.8C18 16.3766 17.9992 16.7488 17.9761 17.0322C17.9539 17.3038 17.9162 17.4045 17.891 17.454C17.7951 17.6422 17.6422 17.7951 17.454 17.891C17.4045 17.9162 17.3038 17.9539 17.0322 17.9761C16.7488 17.9992 16.3766 18 15.8 18L14 18L14 20L15.8 20L15.8385 20C16.3657 20 16.8204 20 17.195 19.9694C17.5904 19.9371 17.9836 19.8658 18.362 19.673C18.9265 19.3854 19.3854 18.9265 19.673 18.362C19.8658 17.9836 19.9371 17.5904 19.9694 17.195C20 16.8205 20 16.3657 20 15.8385L20 15.8L20 8.2ZM12 20L12 18L8.2 18C7.62344 18 7.25117 17.9992 6.96783 17.9761C6.69617 17.9539 6.59545 17.9162 6.54601 17.891C6.35785 17.7951 6.20486 17.6422 6.10899 17.454C6.0838 17.4045 6.04612 17.3038 6.02393 17.0322C6.00078 16.7488 6 16.3766 6 15.8L6 8.2C6 7.62345 6.00078 7.25117 6.02393 6.96784C6.04612 6.69617 6.0838 6.59545 6.10899 6.54601C6.20487 6.35785 6.35785 6.20487 6.54601 6.10899C6.59545 6.0838 6.69617 6.04612 6.96783 6.02393C7.25117 6.00078 7.62345 6 8.2 6L12 6L12 4L8.2 4L8.16146 4C7.63431 3.99998 7.17954 3.99997 6.80497 4.03057C6.40963 4.06287 6.01641 4.13419 5.63803 4.32698C5.07354 4.6146 4.6146 5.07354 4.32698 5.63803C4.13419 6.01641 4.06287 6.40963 4.03057 6.80497C3.99997 7.17955 3.99998 7.63432 4 8.16148L4 8.2L4 15.8L4 15.8385C3.99998 16.3657 3.99997 16.8205 4.03057 17.195C4.06287 17.5904 4.13419 17.9836 4.32698 18.362C4.6146 18.9265 5.07354 19.3854 5.63803 19.673C6.01641 19.8658 6.40963 19.9371 6.80497 19.9694C7.17955 20 7.63432 20 8.16148 20L8.2 20L12 20Z" fill="#fff"/></svg>';
		const flipVertIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" fill="none"><path d="M3 13H21" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path fill-rule="evenodd" clip-rule="evenodd" d="M8.2 4H8.16146C7.63431 3.99998 7.17955 3.99997 6.80497 4.03057C6.40963 4.06287 6.01641 4.13419 5.63803 4.32698C5.07354 4.6146 4.6146 5.07354 4.32698 5.63803C4.13419 6.01641 4.06287 6.40963 4.03057 6.80497C3.99997 7.17954 3.99998 7.63431 4 8.16146V8.2V10H6V8.2C6 7.62345 6.00078 7.25117 6.02393 6.96784C6.04612 6.69617 6.0838 6.59545 6.10899 6.54601C6.20487 6.35785 6.35785 6.20487 6.54601 6.10899C6.59545 6.0838 6.69617 6.04612 6.96784 6.02393C7.25117 6.00078 7.62345 6 8.2 6H15.8C16.3766 6 16.7488 6.00078 17.0322 6.02393C17.3038 6.04612 17.4045 6.0838 17.454 6.10899C17.6422 6.20487 17.7951 6.35785 17.891 6.54601C17.9162 6.59545 17.9539 6.69617 17.9761 6.96784C17.9992 7.25117 18 7.62345 18 8.2V10H20V8.2V8.16148C20 7.63432 20 7.17955 19.9694 6.80497C19.9371 6.40963 19.8658 6.01641 19.673 5.63803C19.3854 5.07354 18.9265 4.6146 18.362 4.32698C17.9836 4.13419 17.5904 4.06287 17.195 4.03057C16.8205 3.99997 16.3657 3.99998 15.8385 4H15.8H8.2ZM20 12H18V15.8C18 16.3766 17.9992 16.7488 17.9761 17.0322C17.9539 17.3038 17.9162 17.4045 17.891 17.454C17.7951 17.6422 17.6422 17.7951 17.454 17.891C17.4045 17.9162 17.3038 17.9539 17.0322 17.9761C16.7488 17.9992 16.3766 18 15.8 18H8.2C7.62345 18 7.25117 17.9992 6.96784 17.9761C6.69617 17.9539 6.59545 17.9162 6.54601 17.891C6.35785 17.7951 6.20487 17.6422 6.10899 17.454C6.0838 17.4045 6.04612 17.3038 6.02393 17.0322C6.00078 16.7488 6 16.3766 6 15.8V12H4V15.8V15.8385C3.99998 16.3657 3.99997 16.8205 4.03057 17.195C4.06287 17.5904 4.13419 17.9836 4.32698 18.362C4.6146 18.9265 5.07354 19.3854 5.63803 19.673C6.01641 19.8658 6.40963 19.9371 6.80497 19.9694C7.17955 20 7.63432 20 8.16148 20H8.2H15.8H15.8385C16.3657 20 16.8205 20 17.195 19.9694C17.5904 19.9371 17.9836 19.8658 18.362 19.673C18.9265 19.3854 19.3854 18.9265 19.673 18.362C19.8658 17.9836 19.9371 17.5904 19.9694 17.195C20 16.8205 20 16.3657 20 15.8385V15.8V12Z" fill="#fff"/></svg>';
		const flipHorButton = document.createElement('button');
		const flipVerButton = document.createElement('button');

		if (settings.flipHorizontallyButton) {
			flipHorButton.role = 'switch';
			ytTweaks.getMessage('flip_video_horizontally').then(function (strg) {
				flipHorButton.title = strg;
				flipHorButton.setAttribute('aria-label', strg);
			});
			flipHorButton.addEventListener('click', function (e) {
				flipVideo(e, true);
			});
			addPlayerControl(flipHorButton, flipHorIcon, settings.hideFlipHorizontallyButton);
		}

		if (settings.flipVerticallyButton) {
			flipVerButton.role = 'switch';
			ytTweaks.getMessage('flip_video_vertically').then(function (strg) {
				flipVerButton.title = strg;
				flipVerButton.setAttribute('aria-label', strg);
			});
			flipVerButton.addEventListener('click', flipVideo);
			addPlayerControl(flipVerButton, flipVertIcon, settings.hideFlipVerticallyButton);
		}

		if (settings.flipHorizontallyHotkey) {
			ytTweaks.getHotkeys()[settings.flipHorizontallyHotkey] = function () {
				flipVideo('', true);
			};
		}

		if (settings.flipVerticallyHotkey) {
			ytTweaks.getHotkeys()[settings.flipVerticallyHotkey] = flipVideo;
		}

		function flipVideo(e, horizontally) {
			getPlayerAndVideo();

			video.style.transition = 'scale 0.25s';
			video.style.translate = video.style.transformOrigin = '';
			const s = video.style.scale.match(/\d*\.?\d+/)?.[0] || 1;
			const invert = parseInt(video.style.rotate || 0) / 90 % 2;

			const horFlipped = flipHorButton.getAttribute('aria-checked') == 'true';
			const vertFlipped = flipVerButton.getAttribute('aria-checked') == 'true';

			video.style.scale = horizontally ? horFlipped ? vertFlipped ? invert ? `${-s} ${s}` : `${s} ${-s}` : s : vertFlipped ? -s : invert ? `${s} ${-s}` : `${-s} ${s}` : vertFlipped ? horFlipped ? invert ? `${s} ${-s}` : `${-s} ${s}` : s : horFlipped ? -s : invert ? `${-s} ${s}` : `${s} ${-s}`;
			horizontally ? flipHorButton.setAttribute('aria-checked', !horFlipped) : flipVerButton.setAttribute('aria-checked', !vertFlipped);		
		}

		ytTweaks.flipVideo = {
			storageChanged() {
				flipHorButton.remove();
				flipVerButton.remove();
			}
		};
	}

	if (settings.rotateButton || settings.rotateAcwButton || settings.rotateHotkey || settings.rotateAcwHotkey) {
		const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24"><path d="M21.37,5.07a1,1,0,0,0-1.3.56l-1,2.45A9,9,0,1,0,17.75,18a1,1,0,0,0-.09-1.41,1,1,0,0,0-1.41.09,7,7,0,1,1,1.2-7.33L14.37,8.07a1,1,0,1,0-.74,1.86l5,2A1,1,0,0,0,19,12a1,1,0,0,0,.93-.63l2-5A1,1,0,0,0,21.37,5.07Z" style="fill: #fff"/></svg>';
		const rotateButton = document.createElement('button');
		const rotateAcwButton = document.createElement('button');

		if (settings.rotateAcwButton) {
			rotateAcwButton.style.scale = '-1 1';
			ytTweaks.getMessage('rotate_video_anti_clockwise').then(function (strg) {
				rotateAcwButton.title = strg;
				rotateAcwButton.setAttribute('aria-label', strg);
			});
			rotateAcwButton.addEventListener('click', function () {
				rotate();
			});
			addPlayerControl(rotateAcwButton, icon, settings.hideRotateAcwButton);
		}

		if (settings.rotateButton) {
			ytTweaks.getMessage('rotate_video_clockwise').then(function (strg) {
				rotateButton.title = strg;
				rotateButton.setAttribute('aria-label', strg);
			});
			rotateButton.addEventListener('click', rotate);
			addPlayerControl(rotateButton, icon, settings.hideRotateButton);
		}

		if (settings.rotateHotkey) {
			ytTweaks.getHotkeys()[settings.rotateHotkey] = function () {
				rotate(true);
			};
		}

		if (settings.rotateAcwHotkey) {
			ytTweaks.getHotkeys()[settings.rotateAcwHotkey] = rotate;
		}

		function rotate(clockwise) {
			getPlayerAndVideo();

			const r = parseInt(video.style.rotate || 0) + (clockwise ? 90 : -90);
			video.style.transition = 'rotate 0.25s, scale 0.25s';
			video.style.translate = video.style.transformOrigin = '';
			video.style.rotate = r + 'deg';

			if (r / 90 % 2 && video.clientWidth > player.clientHeight) {
				video.style.scale = maintainMirrorEffect(player.clientHeight / video.clientWidth);
			}

			else if (r / 90 % 2 && video.clientHeight > player.clientWidth) {
				video.style.scale = maintainMirrorEffect(player.clientWidth / video.clientHeight);
			}

			else if (r / 90 % 2 && video.clientWidth < player.clientHeight) {
				if (video.clientHeight * player.clientHeight / video.clientWidth > player.clientWidth) {
					video.style.scale = maintainMirrorEffect(player.clientWidth / video.clientHeight);
				}
				else video.style.scale = maintainMirrorEffect(player.clientHeight / video.clientWidth);
			}

			else video.style.scale = maintainMirrorEffect(1);

			function maintainMirrorEffect(x) {
				const s = video.style.scale.match(/\-?\d*\.?\d+/g)?.reverse() || [1];

				s[0] = s[0] < 0 ? -x : x;
				s[1] = (s[1] || s[0]) < 0 ? -x : x;

				return `${s[0]} ${s[1]}`;
			}
		}

		ytTweaks.rotateVideo = {
			storageChanged() {
				rotateButton.remove();
				rotateAcwButton.remove();
			}
		};
	}

	if (settings.videoFiltersButton || settings.toggleVideoFiltersHotkey || settings.autoApplyVideoFilters) {
		let filters = settings.videoFilters || {};

		ytTweaks.sheet.textContent += `
		video {
		  filter: var(--yttw-video-filters, initial);
		}

		#yttw-video-filters-panel {
		  color: #eee;
		  direction: ltr;
		  font-size: 12.1px;
		  position: absolute;
		  right: 12px;
		  top: 42px;
		  z-index: 58;
		  background: rgba(0, 0, 0, 0.7);
		  border-radius: 12px;
		  padding: 8px;
		  transition: opacity .1s cubic-bezier(.4, 0, 1, 1), visibility .1s;
		}

		:is(.yttw-sticky-player, .ytp-autohide, .ytp-player-minimized) #yttw-video-filters-panel {
		  opacity: 0;
		  visibility: hidden;
		}

		.yttw-video-filter {
		  display: flex;
		  gap: 4px;
		  align-items: center;
		  justify-content: flex-end;
		}

		.yttw-video-filter span {
		  min-width: 20.23px;
		}

		#yttw-video-filters-panel button {
		  background: transparent;
		  font-family: inherit;
		  font-size: inherit;
		  color: inherit;
		  border: none;
		  border-radius: 17px;
		  width: 100%;
		  height: 22px;
		  transition: background .1s cubic-bezier(0, 0, .2, 1);
		  cursor: pointer;
		}

		#yttw-video-filters-panel button:hover {
		  background: rgba(255, 255, 255, 0.1);
		}

		#yttw-video-filters-panel button:active {
		  background: rgba(255, 255, 255, 0.2);
		}

		.yttw-video-filter input {
		  appearance: none;
		  left: 0;
		  right: 0;
		  display: flex;
		  height: 22px;
		  margin: 0;
		  width: 120px;
		  background-color: transparent;
		  cursor: pointer;
		}

		.yttw-video-filter input::-webkit-slider-runnable-track {
		  background: linear-gradient(to right, white var(--progress), rgba(255, 255, 255, 0.3) 0);
		  height: 2px;
		}

		.yttw-video-filter input::-moz-range-track {
		  background: linear-gradient(to right, white var(--progress), rgba(255, 255, 255, 0.3) 0);
		  height: 2px;
		}

		.yttw-video-filter input::-webkit-slider-thumb {
		  appearance: none;
		  background: #fff;
		  width: 12px;
		  height: 12px;
		  border-radius: 6px;
		  margin-top: -5px;
		}

		.yttw-video-filter input::-moz-range-thumb {
		  appearance: none;
		  background: #fff;
		  width: 12px;
		  height: 12px;
		  border-radius: 8px;
		  border: none;
		}
		`;

		const button = document.createElement('button');

		const popup = document.createElement('div');
		popup.id = 'yttw-video-filters-panel';
		popup.insertAdjacentHTML('afterbegin', `
		<div class="yttw-video-filter">
		  <label for="hue-rotate" data-text="hue"></label>
		  <input type="range" id="hue-rotate" min="0" max="360" step="1" data-default="0" value="${filters['hue-rotate'] ?? 0}" style="--progress: ${(filters['hue-rotate'] ?? 0) / 360 * 100}%">
		  <span>${filters['hue-rotate'] ?? 0}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="saturate" data-text="saturation"></label>
		  <input type="range" id="saturate" min="0" max="200" step="1" data-default="100" value="${filters.saturate ?? 100}" style="--progress: ${(filters.saturate ?? 100) / 200 * 100}%">
		  <span>${filters.saturate ?? 100}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="brightness" data-text="brightness"></label>
		  <input type="range" id="brightness" min="0" max="200" step="1" data-default="100" value="${filters.brightness ?? 100}" style="--progress: ${(filters.brightness ?? 100) / 200 * 100}%">
		  <span>${filters.brightness ?? 100}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="contrast" data-text="contrast"></label>
		  <input type="range" id="contrast" min="0" max="200" step="1" data-default="100" value="${filters.contrast ?? 100}" style="--progress: ${(filters.contrast ?? 100) / 200 * 100}%">
		  <span>${filters.contrast ?? 100}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="blur" data-text="blur"></label>
		  <input type="range" id="blur" min="0" max="50" step="1" data-default="0" value="${filters.blur ?? 0}" style="--progress: ${(filters.blur ?? 0) / 50 * 100}%">
		  <span>${filters.blur ?? 0}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="invert" data-text="color_inversion"></label>
		  <input type="range" id="invert" min="0" max="100" step="1" data-default="0" value="${filters.invert ?? 0}" style="--progress: ${(filters.invert ?? 0) / 100 * 100}%">
		  <span>${filters.invert ?? 0}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="sepia" data-text="sepia"></label>
		  <input type="range" id="sepia" min="0" max="100" step="1" data-default="0" value="${filters.sepia ?? 0}" style="--progress: ${(filters.sepia ?? 0) / 100 * 100}%">
		  <span>${filters.sepia ?? 0}</span>
		</div>
		<div class="yttw-video-filter">
		  <label for="grayscale" data-text="grayscale"></label>
		  <input type="range" id="grayscale" min="0" max="100" step="1" data-default="0" value="${filters.grayscale ?? 0}" style="--progress: ${(filters.grayscale ?? 0) / 100 * 100}%">
		  <span>${filters.grayscale ?? 0}</span>
		</div>
		<button data-text="reset"></button>
		`);

		for (const el of popup.querySelectorAll('[data-text]')) {
			ytTweaks.getMessage(el.dataset.text).then(function(strg) {
				el.textContent = strg;
			});
		}

		if (settings.videoFiltersButton) {
			button.role = 'switch';
			ytTweaks.getMessage('toggle_video_filters').then(function (strg) {
				button.title = strg;
				button.setAttribute('aria-label', strg);
			});
			button.addEventListener('click', toggleFilters);
			addPlayerControl(button, '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 512 512" stroke-width="40px" fill="none" stroke="#fff"><circle cy="184" r="120" cx="256"/><circle cx="344" cy="328" r="120"/><circle cx="168" cy="328" r="120"/></svg>', settings.hideVideoFiltersButton);
		}

		if (settings.toggleVideoFiltersHotkey) {
			ytTweaks.getHotkeys()[settings.toggleVideoFiltersHotkey] = toggleFilters;
		}

		if (settings.autoApplyVideoFilters) applyFilters(true);

		function toggleFilters() {
			if (popup.clientWidth) {
				popup.remove();
				button.removeAttribute('aria-checked');
				video.style.filter = '';
				document.documentElement.style.removeProperty('--yttw-video-filters');
			} else {
				getPlayerAndVideo();
				player.appendChild(popup);
				button.setAttribute('aria-checked', true);
				player.wakeUpControls();
				applyFilters();
			}
		}

		let timeoutId;
		function handleInput(e) {
			filters[e.target.id] = e.target.valueAsNumber;
			e.target.nextElementSibling.textContent = e.target.valueAsNumber;
			e.target.style.setProperty('--progress', e.target.valueAsNumber / e.target.max * 100 + '%');

			applyFilters();			
			clearTimeout(timeoutId);
			timeoutId = setTimeout(saveSettings, 2000);
		}

		function applyFilters(auto) {
			let strg = '';

			if ('hue-rotate' in filters) strg += `hue-rotate(${filters['hue-rotate']}deg)`;
			if ('saturate' in filters) strg += `saturate(${filters.saturate}%)`;
			if ('brightness' in filters) strg += `brightness(${filters.brightness}%)`;
			if ('contrast' in filters) strg += `contrast(${filters.contrast}%)`;
			if ('blur' in filters) strg += `blur(${filters.blur}px)`;
			if ('invert' in filters) strg += `invert(${filters.invert}%)`;
			if ('sepia' in filters) strg += `sepia(${filters.sepia}%)`;
			if ('grayscale' in filters) strg += `grayscale(${filters.grayscale}%)`;

			auto ? document.documentElement.style.setProperty('--yttw-video-filters', strg) : video.style.filter = strg;
		}

		popup.addEventListener('input', handleInput);
		popup.addEventListener('keydown', function(e) {
			e.stopPropagation();
			player.wakeUpControls();
		});

		popup.lastElementChild.addEventListener('click', function(e) {
			filters = {};
			video.style.filter = '';
			document.documentElement.style.removeProperty('--yttw-video-filters');
			for (const input of popup.querySelectorAll('input')) {
				input.value = input.dataset.default;
				input.nextElementSibling.textContent = input.value;
				input.style.setProperty('--progress', input.value / input.max * 100 + '%');
			}
			saveSettings();
		});

		function saveSettings() {
			document.dispatchEvent(new CustomEvent('yttwSaveSetting', {
				detail: {
					videoFilters: filters
				}
			}));
		}

		ytTweaks.videoFilters = {
			storageChanged() {
				button.remove();
				popup.remove();
				if (video) video.style.filter = '';
			},
		};
	}
});