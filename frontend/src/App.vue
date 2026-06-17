<template>
  <div class="min-h-screen p-4 flex flex-col gap-4 max-w-6xl mx-auto">
    <h1 class="text-3xl font-bold text-purple-400">盲文翻译与触觉学习器</h1>

    <div class="flex gap-2">
      <button v-for="t in tabs" :key="t.id" @click="activeTab = t.id"
        class="px-4 py-2 rounded text-sm"
        :class="activeTab === t.id ? 'bg-purple-500 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
        {{ t.label }}
      </button>
    </div>

    <!-- Translate -->
    <div v-if="activeTab === 'translate'" class="grid grid-cols-2 gap-4">
      <div class="bg-gray-900 rounded-xl p-4">
        <h3 class="text-purple-300 font-bold mb-2">文本输入</h3>
        <textarea v-model="store.inputText" @input="store.translate()"
          class="w-full h-32 bg-gray-800 rounded p-3 text-white resize-none" placeholder="输入英文文本..." />
      </div>
      <div class="bg-gray-900 rounded-xl p-4">
        <h3 class="text-purple-300 font-bold mb-2">盲文输出</h3>
        <div class="text-4xl tracking-wider text-purple-300 h-16">{{ store.brailleUnicode }}</div>
        <div class="flex flex-wrap gap-2 mt-3">
          <BrailleCell v-for="(dots, i) in store.brailleOutput" :key="i" :dots="dots" :size="40" />
        </div>
      </div>
    </div>

    <!-- Learn -->
    <div v-if="activeTab === 'learn'" class="flex flex-col gap-4">
      <div class="flex gap-2">
        <button @click="store.setLearnMode('charToBraille')"
          class="px-3 py-1.5 rounded text-sm"
          :class="store.learnMode === 'charToBraille' ? 'bg-indigo-500 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
          看字猜盲文
        </button>
        <button @click="store.setLearnMode('brailleToChar')"
          class="px-3 py-1.5 rounded text-sm"
          :class="store.learnMode === 'brailleToChar' ? 'bg-indigo-500 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
          看盲文猜字
        </button>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-gray-900 rounded-xl p-4 flex flex-col items-center gap-4">
          <h3 class="text-purple-300 font-bold">
            {{ store.learnMode === 'charToBraille' ? '看字猜盲文' : '看盲文猜字' }}
          </h3>
          <div v-if="!store.quizStarted">
            <button @click="store.generateQuiz()" class="bg-purple-500 px-6 py-3 rounded-lg text-lg hover:bg-purple-400">
              开始训练
            </button>
          </div>

          <!-- charToBraille: show char, pick dots -->
          <div v-if="store.quizStarted && store.learnMode === 'charToBraille'" class="flex flex-col items-center gap-3">
            <div class="text-7xl font-bold text-purple-400">{{ store.quizChar }}</div>
            <div class="text-sm text-gray-400">点击下方 6 点阵选择对应盲文</div>
            <div class="grid grid-cols-2 gap-2 p-4 bg-gray-800 rounded-xl">
              <button v-for="d in 6" :key="d" @click="store.toggleDot(d)"
                class="w-14 h-14 rounded-full border-2 transition-all"
                :class="store.selectedDots.includes(d) ? 'bg-purple-500 border-purple-400 scale-110' : 'bg-gray-700 border-gray-600 hover:border-purple-400'">
                <span class="text-xs">{{ d }}</span>
              </button>
            </div>
            <button @click="store.checkQuizAnswer()" class="bg-purple-500 px-6 py-2 rounded hover:bg-purple-400">确认</button>
          </div>

          <!-- brailleToChar: show braille, pick char -->
          <div v-if="store.quizStarted && store.learnMode === 'brailleToChar'" class="flex flex-col items-center gap-3">
            <BrailleCell :dots="store.quizDots" :size="80" />
            <div class="text-sm text-gray-400">选择对应的字符</div>
            <div class="grid grid-cols-2 gap-3">
              <button v-for="opt in store.quizOptions" :key="opt" @click="store.checkBrailleToCharAnswer(opt)"
                class="w-16 h-16 rounded-xl bg-gray-800 border-2 border-gray-600 text-2xl font-bold text-purple-300 hover:border-purple-400 hover:bg-gray-700 transition-all">
                {{ opt }}
              </button>
            </div>
          </div>
        </div>

        <div class="bg-gray-900 rounded-xl p-4">
          <div class="flex justify-between mb-2">
            <h3 class="text-purple-300 font-bold">统计</h3>
            <button @click="store.resetScore()" class="text-red-400 text-xs hover:underline">重置</button>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center mb-3">
            <div class="bg-gray-800 rounded p-2">
              <div class="text-2xl font-bold text-green-400">{{ store.score.correct }}</div>
              <div class="text-xs text-gray-400">正确</div>
            </div>
            <div class="bg-gray-800 rounded p-2">
              <div class="text-2xl font-bold text-red-400">{{ store.score.total - store.score.correct }}</div>
              <div class="text-xs text-gray-400">错误</div>
            </div>
            <div class="bg-gray-800 rounded p-2">
              <div class="text-2xl font-bold text-purple-400">{{ store.score.total ? Math.round(store.score.correct / store.score.total * 100) : 0 }}%</div>
              <div class="text-xs text-gray-400">正确率</div>
            </div>
          </div>
          <div class="space-y-1 max-h-48 overflow-y-auto">
            <div v-for="(h, i) in store.history.slice(0, 20)" :key="i"
              class="flex justify-between items-center bg-gray-800 rounded p-2 text-sm"
              :class="h.correct ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'">
              <span class="flex items-center gap-2">
                <span class="text-xs px-1.5 py-0.5 rounded"
                  :class="h.mode === 'charToBraille' ? 'bg-indigo-900 text-indigo-300' : 'bg-teal-900 text-teal-300'">
                  {{ h.mode === 'charToBraille' ? '字→文' : '文→字' }}
                </span>
                {{ h.input }}
              </span>
              <span>{{ h.correct ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Reference -->
    <div v-if="activeTab === 'ref'" class="bg-gray-900 rounded-xl p-4">
      <h3 class="text-purple-300 font-bold mb-3">盲文速查表</h3>
      <div class="grid grid-cols-6 md:grid-cols-9 gap-3">
        <div v-for="(dots, char) in brailleMap" :key="char" class="flex flex-col items-center">
          <div class="text-xl font-bold text-purple-400">{{ char }}</div>
          <BrailleCell :dots="dots" :size="30" />
          <div class="text-xs text-gray-500">{{ dots.join(',') }}</div>
        </div>
      </div>
    </div>

    <button @click="doExport" class="bg-green-700 px-4 py-2 rounded self-start hover:bg-green-600 text-sm">
      导出翻译文本
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useBrailleStore } from './store/braille'
import { BRAILLE_MAP } from './utils/braille'
import BrailleCell from './components/BrailleCell.vue'

const store = useBrailleStore()
const brailleMap = BRAILLE_MAP
const tabs = [
  { id: 'translate', label: '翻译模式' },
  { id: 'learn', label: '训练模式' },
  { id: 'ref', label: '速查表' },
]
const activeTab = ref('translate')

function doExport() {
  const text = store.exportPDF()
  const blob = new Blob([text], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'braille-output.txt'
  a.click()
}
</script>
