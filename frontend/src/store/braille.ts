import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { BRAILLE_MAP, textToBraille, brailleToText, dotsToUnicode } from '../utils/braille'
import type { LearnMode } from '../types'

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export const useBrailleStore = defineStore('braille', () => {
  const inputText = ref('')
  const brailleOutput = ref<number[][]>([])
  const learnMode = ref<LearnMode>('charToBraille')
  const quizChar = ref('')
  const selectedDots = ref<number[]>([])
  const score = ref({ correct: 0, total: 0 })
  const history = ref<{ input: string; correct: boolean; mode: LearnMode }[]>([])
  const quizDots = ref<number[]>([])
  const quizOptions = ref<string[]>([])
  const quizStarted = ref(false)

  const brailleUnicode = computed(() =>
    brailleOutput.value.map(d => dotsToUnicode(d)).join('')
  )

  function translate() {
    brailleOutput.value = textToBraille(inputText.value)
  }

  function generateQuiz() {
    if (learnMode.value === 'charToBraille') {
      generateCharToBrailleQuiz()
    } else if (learnMode.value === 'brailleToChar') {
      generateBrailleToCharQuiz()
    }
    quizStarted.value = true
  }

  function generateCharToBrailleQuiz() {
    quizChar.value = CHARS[Math.floor(Math.random() * CHARS.length)]
    selectedDots.value = []
  }

  function generateBrailleToCharQuiz() {
    const answer = CHARS[Math.floor(Math.random() * CHARS.length)]
    quizDots.value = [...(BRAILLE_MAP[answer] || [])]
    const opts = new Set<string>([answer])
    while (opts.size < 4) {
      opts.add(CHARS[Math.floor(Math.random() * CHARS.length)])
    }
    quizOptions.value = shuffle([...opts])
  }

  function shuffle(arr: string[]): string[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }

  function toggleDot(dot: number) {
    const idx = selectedDots.value.indexOf(dot)
    if (idx >= 0) selectedDots.value.splice(idx, 1)
    else selectedDots.value.push(dot)
  }

  function checkQuizAnswer() {
    const correct = JSON.stringify([...selectedDots.value].sort()) === JSON.stringify([...(BRAILLE_MAP[quizChar.value] || [])].sort())
    score.value.total++
    if (correct) score.value.correct++
    history.value.unshift({ input: quizChar.value, correct, mode: 'charToBraille' })
    if (navigator.vibrate) navigator.vibrate(correct ? 100 : [100, 50, 100])
    generateQuiz()
  }

  function checkBrailleToCharAnswer(char: string) {
    const correctDots = [...(BRAILLE_MAP[char] || [])].sort()
    const expected = [...quizDots.value].sort()
    const correct = JSON.stringify(correctDots) === JSON.stringify(expected)
    score.value.total++
    if (correct) score.value.correct++
    history.value.unshift({ input: char, correct, mode: 'brailleToChar' })
    if (navigator.vibrate) navigator.vibrate(correct ? 100 : [100, 50, 100])
    generateQuiz()
  }

  function resetScore() {
    score.value = { correct: 0, total: 0 }
    history.value = []
  }

  function setLearnMode(mode: LearnMode) {
    learnMode.value = mode
    quizStarted.value = false
    quizChar.value = ''
    quizDots.value = []
    quizOptions.value = []
    selectedDots.value = []
  }

  function exportPDF(): string {
    const lines = inputText.value.toUpperCase().split('')
    let out = '盲文翻译输出\n\n'
    for (const ch of lines) {
      const dots = BRAILLE_MAP[ch] || []
      out += `${ch} → [${dots.join(',')}] ${dotsToUnicode(dots)}\n`
    }
    return out
  }

  return {
    inputText, brailleOutput, learnMode, quizChar, selectedDots, score, history,
    quizDots, quizOptions, quizStarted,
    brailleUnicode, translate, generateQuiz, toggleDot,
    checkQuizAnswer, checkBrailleToCharAnswer, resetScore, setLearnMode, exportPDF
  }
})
