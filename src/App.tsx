import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import './App.css'

type Screen =
  | 'main'
  | 'input'
  | 'drawing'
  | 'slot'
  | 'result'

type VideoKey = 'radish01' | 'radish02'

type SlotItem = {
  name: string
  delay: number
}

// 영상 파일 설정
const VIDEO_CONFIG = {
  radish01: {
    src: './videos/radish_01.mp4',
  },
  radish02: {
    src: './videos/radish_02.mp4',
  },
}

// 당첨자 이름 위치 설정
const WINNER_CONFIG = {
  x: 50,
  y: 50,
  rotation: 0,
  fontSize: 5,
}

// 배경음악 설정
const BGM_CONFIG = {
  src: './sounds/bgm.mp3',
  volume: 0.4,
}

const DRUMROLL_CONFIG = {
  src: './sounds/drumroll.mp3',
  volume: 0.65,
}

// 슬롯머신 설정
const SLOT_CONFIG = {
  fastDelay: 65,
  minimumRounds: 24,
  slowDelays: [100, 130, 170, 220, 280, 350, 450, 600],
}

// ========================================
// 랜덤 추첨
// ========================================

function randomIndex(length: number) {
  const array = new Uint32Array(1)
  const limit = Math.floor(2 ** 32 / length) * length

  do {
    crypto.getRandomValues(array)
  } while (array[0] >= limit)

  return array[0] % length
}

// 참가자 배열 무작위 섞기
function shuffleNames(names: string[]) {
  const shuffled = [...names]

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)

    ;[shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ]
  }

  return shuffled
}

// 슬롯머신 이름 등장 순서 생성
function createSlotSequence(names: string[]): SlotItem[] {
  const shuffled = shuffleNames(names)
  const sequence: SlotItem[] = []

  const count = Math.max(
    shuffled.length,
    SLOT_CONFIG.minimumRounds
  )

  // 빠른 이름 교체
  for (let i = 0; i < count; i++) {
    sequence.push({
      name: shuffled[i % shuffled.length],
      delay: SLOT_CONFIG.fastDelay,
    })
  }

  // 점진적인 감속
  SLOT_CONFIG.slowDelays.forEach((delay) => {
    sequence.push({
      name: names[randomIndex(names.length)],
      delay,
    })
  })

  return sequence
}

// 당첨 축하 효과
function celebrate() {
  confetti({
    particleCount: 180,
    spread: 100,
    origin: { y: 0.65 },
    colors: [
      '#84a95c',
      '#ffd76a',
      '#ffffff',
      '#ef9f82',
    ],
  })
}

function App() {
  const [screen, setScreen] = useState<Screen>('main')
  const [input, setInput] = useState('')

  const [selectedVideo, setSelectedVideo] =
    useState<VideoKey>('radish01')

  const [winner, setWinner] = useState('')
  const [round, setRound] = useState(0)
  const [videoError, setVideoError] = useState(false)
  const [playbackBlocked, setPlaybackBlocked] = useState(false)

  // 음악 상태
  const [musicEnabled, setMusicEnabled] = useState(true)

  const [isMusicPlaying, setIsMusicPlaying] =
    useState(false)

  // 슬롯머신 상태
  const [slotSequence, setSlotSequence] =
    useState<SlotItem[]>([])

  const [slotIndex, setSlotIndex] = useState(0)

  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const drumrollRef = useRef<HTMLAudioElement>(null)

  // 참가자 이름 배열
  const names = input
    .split('\n')
    .map((name) => name.trim())
    .filter(Boolean)

  const config = VIDEO_CONFIG[selectedVideo]

  const currentSlot = slotSequence[slotIndex]

  const isBgmScreen =
    screen === 'main' || screen === 'input'

  // ========================================
  // 배경음악 자동 제어
  // ========================================

  useEffect(() => {
    const audio = audioRef.current

    if (!audio) return

    audio.volume = BGM_CONFIG.volume

    if (musicEnabled && isBgmScreen) {
      if (audio.paused) {
        void audio.play().catch(() => {})
      }
    } else {
      audio.pause()
    }
  }, [musicEnabled, isBgmScreen])

  // ========================================
// 슬롯머신 드럼롤 효과음
// ========================================

useEffect(() => {
  const audio = drumrollRef.current

  if (!audio) return

  audio.volume = DRUMROLL_CONFIG.volume

  if (screen === 'slot') {
    audio.currentTime = 0

    void audio.play().catch(() => {
      console.warn('드럼롤 효과음을 재생하지 못했습니다.')
    })
  } else {
    audio.pause()
    audio.currentTime = 0
  }

  return () => {
    audio.pause()
  }

}, [screen])

  // ========================================
  // 슬롯머신 애니메이션
  // ========================================

  useEffect(() => {
    if (screen !== 'slot') return

    const item = slotSequence[slotIndex]

    if (!item) return

    const timer = window.setTimeout(() => {
      if (slotIndex + 1 < slotSequence.length) {
        // 다음 참가자 이름으로 이동
        setSlotIndex((previous) => previous + 1)
      } else {
        // 슬롯머신 종료 및 최종 당첨자 공개
        setScreen('result')
        celebrate()
      }
    }, item.delay)

    return () => window.clearTimeout(timer)

  }, [screen, slotIndex, slotSequence])

  

  // ========================================
  // 배경음악 재생
  // ========================================

  const playMusic = () => {
    const audio = audioRef.current

    if (!audio || !musicEnabled) return

    audio.volume = BGM_CONFIG.volume

    if (audio.paused) {
      void audio.play().catch(() => {
        setIsMusicPlaying(false)
      })
    }
  }

  // ========================================
  // 배경음악 정지
  // ========================================

  const stopMusic = () => {
    const audio = audioRef.current

    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }

    setIsMusicPlaying(false)
  }

  // ========================================
  // 배경음악 ON / OFF
  // ========================================

  const toggleMusic = async () => {
    const audio = audioRef.current

    if (!audio) return

    if (isMusicPlaying) {
      setMusicEnabled(false)
      audio.pause()
    } else {
      setMusicEnabled(true)
      audio.volume = BGM_CONFIG.volume

      try {
        await audio.play()
      } catch {
        setIsMusicPlaying(false)
        alert('배경음악 파일을 확인해 주세요.')
      }
    }
  }

  // ========================================
  // 화면 이동
  // ========================================

  const goToMain = () => {
    setScreen('main')
    playMusic()
  }

  const goToInput = () => {
    setScreen('input')
    playMusic()
  }

  // ========================================
  // 추첨 시작
  // ========================================

  const startDrawing = () => {
    if (names.length === 0 || names.length > 100) {
      return
    }

    stopMusic()

    // 실제 당첨자는 한 번만 무작위 선정
    const pickedName = names[randomIndex(names.length)]

    setWinner(pickedName)

    // 슬롯머신에 등장할 이름 목록 생성
    setSlotSequence(createSlotSequence(names))
    setSlotIndex(0)

    // 영상 1부터 재생
    setSelectedVideo('radish01')

    setVideoError(false)
    setPlaybackBlocked(false)
    setRound((previous) => previous + 1)
    setScreen('drawing')
  }

  // ========================================
  // 영상 종료 처리
  // ========================================

  const handleVideoEnded = () => {
    if (screen !== 'drawing') return

    if (selectedVideo === 'radish01') {
      // 영상 1 종료 → 영상 2 재생
      setPlaybackBlocked(false)
      setSelectedVideo('radish02')
    } else {
      // 영상 2 종료 → 슬롯머신 시작
      setSlotIndex(0)
      setScreen('slot')
    }
  }

  // ========================================
  // 전체 화면 전환
  // ========================================

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      alert(
        '브라우저에서 F11을 눌러 전체 화면으로 전환해 주세요.'
      )
    }
  }

  return (
    <main className="game">

      {/* 전체 화면 버튼 */}

      <button
        className="fullscreen-button"
        onClick={toggleFullscreen}
      >
        ⛶ 전체 화면
      </button>

      {/* 전역 배경음악 플레이어 */}

      <audio
        ref={audioRef}
        src={BGM_CONFIG.src}
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onError={() => setIsMusicPlaying(false)}
      />
      {/* 슬롯머신 드럼롤 효과음 */}

        <audio
          ref={drumrollRef}
          src={DRUMROLL_CONFIG.src}
          loop
          preload="auto"
      />
      {/* 배경음악 버튼 */}

      {isBgmScreen && (
        <button
          className="fullscreen-button"
          style={{
            left: '20px',
            right: 'auto',
          }}
          aria-pressed={isMusicPlaying}
          onClick={toggleMusic}
        >
          {isMusicPlaying
            ? '🔊 음악 ON'
            : musicEnabled
              ? '🔊 음악 재생'
              : '🔇 음악 OFF'}
        </button>
      )}

      {/* ========================================
          1. 메인 화면
      ======================================== */}

      {screen === 'main' && (
        <section className="main-screen">

          <video
            className="thumbnail-video"
            src="./videos/thumbnail.mp4"
            autoPlay
            loop
            muted
            playsInline
          />

          <div className="main-content">

            <button
              className="primary-button"
              onClick={goToInput}
            >
              게임 시작
            </button>

          </div>

        </section>
      )}

      {/* ========================================
          2. 참가자 입력 화면
      ======================================== */}

      {screen === 'input' && (
        <section className="input-screen">

          <div className="input-card">

            <h1>🌱 무 심기</h1>

            <p>
              무밭에 참가자들의 이름을 심어주세요!
            </p>

            <textarea
              value={input}
              onChange={(event) => {
                setInput(event.target.value)
              }}
              placeholder={
                '김민수\n이지은\n박지훈\n최유진'
              }
            />

            <div className="input-information">

              <span
                className={
                  names.length > 100 ? 'error' : ''
                }
              >
                등록 인원: {names.length} / 100명
              </span>

              <button onClick={() => setInput('')}>
                초기화
              </button>

            </div>

            {names.length > 100 && (
              <p className="error">
                최대 100명까지 등록할 수 있습니다.
              </p>
            )}

            <button
              className="primary-button"
              onClick={startDrawing}
              disabled={
                names.length === 0 ||
                names.length > 100
              }
            >
              무 뽑기 시작!
            </button>

            <button
              className="secondary-button"
              onClick={goToMain}
            >
              메인 화면으로
            </button>

          </div>

        </section>
      )}

      {/* ========================================
          3. 영상 재생 / 슬롯머신 / 당첨
      ======================================== */}

      {(screen === 'drawing' ||
        screen === 'slot' ||
        screen === 'result') && (

        <section className="drawing-screen">

          <div className="video-stage">

            {/* 영상 플레이어 */}

            <video
              key={`${round}-${selectedVideo}`}
              ref={videoRef}
              className="drawing-video"
              src={config.src}
              autoPlay
              playsInline
              preload="auto"
              onEnded={handleVideoEnded}
              onPlay={() => setPlaybackBlocked(false)}
              onCanPlay={(event) => {
                const video = event.currentTarget

                if (
                  screen === 'drawing' &&
                  video.paused &&
                  !video.ended
                ) {
                  void video.play().catch(() => {
                    setPlaybackBlocked(true)
                  })
                }
              }}
              onError={() => setVideoError(true)}
            />

            {/* ========================================
                슬롯머신 이름 애니메이션
            ======================================== */}

            {screen === 'slot' && currentSlot && (

              <div
                className="slot-machine"
                style={{
                  left: `${WINNER_CONFIG.x}%`,
                  top: `${WINNER_CONFIG.y}%`,
                  transform: `
                    translate(-50%, -50%)
                    rotate(${WINNER_CONFIG.rotation}deg)
                  `,
                  fontSize: `${WINNER_CONFIG.fontSize}cqw`,
                }}
                aria-hidden="true"
              >

                <div
                  key={slotIndex}
                  className="slot-name"
                  style={{
                    animationDuration: `${Math.min(
                      currentSlot.delay,
                      180
                    )}ms`,
                  }}
                >
                  {currentSlot.name}
                </div>

              </div>

            )}

            {/* ========================================
                최종 당첨자 이름
            ======================================== */}

            {screen === 'result' &&
              selectedVideo === 'radish02' && (

              <div
                className="winner-name"
                style={{
                  left: `${WINNER_CONFIG.x}%`,
                  top: `${WINNER_CONFIG.y}%`,
                  transform: `
                    translate(-50%, -50%)
                    rotate(${WINNER_CONFIG.rotation}deg)
                  `,
                  fontSize: `${WINNER_CONFIG.fontSize}cqw`,
                }}
                aria-live="polite"
              >
                {winner}
              </div>

            )}

          </div>

          {/* 자동 재생 차단 처리 */}

          {screen === 'drawing' &&
            playbackBlocked &&
            !videoError && (

            <button
              className="primary-button"
              onClick={() => {
                void videoRef.current?.play().catch(() => {
                  setPlaybackBlocked(true)
                })
              }}
            >
              영상 재생
            </button>

          )}

          {/* 영상 오류 처리 */}

          {videoError && (
            <div>

              <p className="error">
                영상 파일을 불러오지 못했습니다.
                파일명과 경로를 확인해 주세요.
              </p>

              <button
                className="secondary-button"
                onClick={goToInput}
              >
                입력 화면으로 돌아가기
              </button>

            </div>
          )}

          {/* ========================================
              4. 추첨 종료 후 버튼
          ======================================== */}

          {screen === 'result' && (

            <div className="result-controls">

              <div className="result-buttons">

                <button
                  className="primary-button"
                  onClick={startDrawing}
                >
                  다시 추첨하기
                </button>

                <button
                  className="secondary-button"
                  onClick={goToInput}
                >
                  이름 수정
                </button>

                <button
                  className="secondary-button"
                  onClick={goToMain}
                >
                  메인 화면
                </button>

              </div>

            </div>

          )}

        </section>

      )}

    </main>
  )
}

export default App