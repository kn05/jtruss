<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

// --- State ---
const nodes = ref([])
const members = ref([])
const currentMode = ref('select') // select, node, member
const selection = ref({ type: null, id: null }) // { type: 'node'|'member', id: string }

// 부재 그리기 임시 상태
const tempStartNodeId = ref(null)
const mousePos = ref({ x: 0, y: 0 })

// 캔버스 참조
const canvasArea = ref(null)

// --- Tools Definition ---
const tools = [
  { id: 'select', label: '선택 (Select)', icon: '👆' },
  { id: 'node', label: '절점 (Node)', icon: '🔵' },
  { id: 'member', label: '부재 (Member)', icon: '📏' },
]

// --- Computed ---
const currentToolLabel = computed(() => {
  const t = tools.find((t) => t.id === currentMode.value)
  return t ? t.label : ''
})

const currentInstruction = computed(() => {
  switch (currentMode.value) {
    case 'select':
      return '요소를 클릭하여 속성을 확인하거나 삭제하세요.'
    case 'node':
      return '빈 공간을 클릭하여 절점을 생성하세요.'
    case 'member':
      return '시작 절점을 클릭하고 도착 절점을 클릭하여 연결하세요.'
    default:
      return ''
  }
})

const selectedNode = computed(() => {
  if (selection.value.type === 'node') {
    return nodes.value.find((n) => n.id === selection.value.id)
  }
  return null
})

const selectedMember = computed(() => {
  if (selection.value.type === 'member') {
    return members.value.find((m) => m.id === selection.value.id)
  }
  return null
})

const tempLine = computed(() => {
  if (currentMode.value === 'member' && tempStartNodeId.value) {
    const startNode = getNode(tempStartNodeId.value)
    if (!startNode) return null
    return {
      x1: startNode.x,
      y1: startNode.y,
      x2: mousePos.value.x,
      y2: mousePos.value.y,
    }
  }
  return null
})

// --- Helper Methods ---
const generateId = () => Math.random().toString(36).substr(2, 9)

const getNode = (id) => nodes.value.find((n) => n.id === id)

// 스냅핑 (Grid Snapping 20px)
const snapToGrid = (val) => Math.round(val / 20) * 20

const calculateLength = (member) => {
  const start = getNode(member.startId)
  const end = getNode(member.endId)
  if (!start || !end) return 0
  const dx = end.x - start.x
  const dy = end.y - start.y
  return Math.sqrt(dx * dx + dy * dy)
}

// --- Event Handlers ---

const setMode = (mode) => {
  currentMode.value = mode
  selection.value = { type: null, id: null }
  tempStartNodeId.value = null // 리셋
}

const handleMouseMove = (e) => {
  if (!canvasArea.value) return
  const rect = canvasArea.value.getBoundingClientRect()
  mousePos.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  }
}

// 캔버스 빈 공간 클릭 (주로 절점 생성 또는 선택 해제)
const handleCanvasClick = (e) => {
  if (!canvasArea.value) return
  const rect = canvasArea.value.getBoundingClientRect()
  const x = snapToGrid(e.clientX - rect.left)
  const y = snapToGrid(e.clientY - rect.top)

  if (currentMode.value === 'node') {
    // 같은 위치에 절점이 있는지 확인
    const exists = nodes.value.some((n) => Math.abs(n.x - x) < 5 && Math.abs(n.y - y) < 5)
    if (!exists) {
      const newNode = {
        id: generateId(),
        x,
        y,
        support: 'none', // none, pin, roller, fixed
      }
      nodes.value.push(newNode)
    }
  } else if (currentMode.value === 'select') {
    selection.value = { type: null, id: null }
  } else if (currentMode.value === 'member') {
    // 부재 그리기 중 빈 공간 클릭 시 취소
    tempStartNodeId.value = null
  }
}

// 절점 클릭 핸들러
const handleNodeClick = (node) => {
  if (currentMode.value === 'select') {
    selection.value = { type: 'node', id: node.id }
  } else if (currentMode.value === 'member') {
    if (!tempStartNodeId.value) {
      // 첫 번째 절점 선택
      tempStartNodeId.value = node.id
    } else {
      // 두 번째 절점 선택 (부재 생성)
      if (tempStartNodeId.value !== node.id) {
        // 중복 부재 체크
        const exists = members.value.some(
          (m) =>
            (m.startId === tempStartNodeId.value && m.endId === node.id) ||
            (m.startId === node.id && m.endId === tempStartNodeId.value),
        )

        if (!exists) {
          members.value.push({
            id: generateId(),
            startId: tempStartNodeId.value,
            endId: node.id,
          })
        }
        tempStartNodeId.value = null // 초기화
      }
    }
  }
}

const selectMember = (id) => {
  if (currentMode.value === 'select') {
    selection.value = { type: 'member', id }
  }
}

// 삭제 기능
const deleteSelection = () => {
  if (!selection.value.id) return

  if (selection.value.type === 'node') {
    const nodeId = selection.value.id
    // 연결된 부재 먼저 삭제
    members.value = members.value.filter((m) => m.startId !== nodeId && m.endId !== nodeId)
    // 절점 삭제
    nodes.value = nodes.value.filter((n) => n.id !== nodeId)
  } else if (selection.value.type === 'member') {
    members.value = members.value.filter((m) => m.id !== selection.value.id)
  }

  selection.value = { type: null, id: null }
}

const clearCanvas = () => {
  if (confirm('모든 내용을 지우시겠습니까?')) {
    nodes.value = []
    members.value = []
    selection.value = { type: null, id: null }
    tempStartNodeId.value = null
  }
}

// --- Analyze / Export ---
const analyze = () => {
  if (nodes.value.length === 0) {
    alert('해석할 구조물이 없습니다.')
    return
  }

  const payload = {
    nodes: nodes.value.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      support: n.support,
    })),
    members: members.value.map((m) => ({
      id: m.id,
      startNode: m.startId,
      endNode: m.endId,
      length: calculateLength(m),
    })),
  }

  console.log('--- Backend 전송 데이터 ---')
  console.log(JSON.stringify(payload, null, 2))
  alert(
    '데이터가 생성되었습니다. 브라우저 콘솔(F12)을 확인하세요.\n\n' +
      JSON.stringify(payload).substring(0, 100) +
      '...',
  )
}

// 키보드 이벤트 핸들러
const handleKeydown = (e) => {
  if (e.key === 'Delete' || e.key === 'Backspace') {
    deleteSelection()
  }
  if (e.key === 'Escape') {
    selection.value = { type: null, id: null }
    tempStartNodeId.value = null
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="flex flex-col h-full w-full bg-gray-100 text-gray-800 font-sans overflow-hidden">
    <!-- 상단 헤더 -->
    <header class="bg-white shadow p-4 z-10 flex justify-between items-center shrink-0">
      <div class="flex items-center gap-2">
        <h1 class="text-xl font-bold text-slate-800">🏗️ 트러스 구조 해석기</h1>
      </div>
      <div class="flex gap-3">
        <button
          @click="clearCanvas"
          class="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition"
        >
          초기화
        </button>
        <button
          @click="analyze"
          class="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded hover:bg-blue-700 shadow transition flex items-center gap-2"
        >
          <span>데이터 분석 (Console)</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </svg>
        </button>
      </div>
    </header>

    <div class="flex flex-1 overflow-hidden relative">
      <!-- 왼쪽 툴바 -->
      <aside class="w-64 bg-white border-r flex flex-col shadow-sm z-10 shrink-0">
        <div class="p-4 border-b">
          <h2 class="text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wider">도구</h2>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="tool in tools"
              :key="tool.id"
              @click="setMode(tool.id)"
              :class="[
                'p-3 rounded flex flex-col items-center justify-center gap-2 border transition',
                currentMode === tool.id
                  ? 'bg-blue-50 border-blue-500 text-blue-700'
                  : 'bg-gray-50 border-gray-200 hover:bg-gray-100',
              ]"
            >
              <span class="text-2xl">{{ tool.icon }}</span>
              <span class="text-xs font-medium">{{ tool.label }}</span>
            </button>
          </div>
        </div>

        <!-- 속성 패널 (선택된 요소가 있을 때) -->
        <div class="p-4 flex-1 overflow-y-auto">
          <h2 class="text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wider">속성</h2>

          <div v-if="selectedNode" class="space-y-4">
            <div class="p-3 bg-slate-50 rounded border">
              <p class="text-xs text-gray-500 mb-1">선택됨: 절점 (Node)</p>
              <p class="font-mono text-sm">ID: {{ selectedNode.id }}</p>
              <p class="font-mono text-sm">X: {{ selectedNode.x }}, Y: {{ selectedNode.y }}</p>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-2">지지 조건 (Support)</label>
              <div class="space-y-2">
                <label
                  class="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    v-model="selectedNode.support"
                    value="none"
                    class="text-blue-600"
                  />
                  <span class="text-sm">없음 (자유)</span>
                </label>
                <label
                  class="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    v-model="selectedNode.support"
                    value="pin"
                    class="text-blue-600"
                  />
                  <span class="text-sm">힌지 (Pin)</span>
                  <span class="text-xs text-gray-400 ml-auto">△</span>
                </label>
                <label
                  class="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    v-model="selectedNode.support"
                    value="roller"
                    class="text-blue-600"
                  />
                  <span class="text-sm">롤러 (Roller)</span>
                  <span class="text-xs text-gray-400 ml-auto">◯</span>
                </label>
                <label
                  class="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    v-model="selectedNode.support"
                    value="fixed"
                    class="text-blue-600"
                  />
                  <span class="text-sm">고정 (Fixed)</span>
                  <span class="text-xs text-gray-400 ml-auto">///</span>
                </label>
              </div>
            </div>
          </div>

          <div v-else-if="selectedMember" class="space-y-4">
            <div class="p-3 bg-slate-50 rounded border">
              <p class="text-xs text-gray-500 mb-1">선택됨: 부재 (Member)</p>
              <p class="font-mono text-sm">ID: {{ selectedMember.id }}</p>
              <p class="font-mono text-sm">Start: Node {{ selectedMember.startId }}</p>
              <p class="font-mono text-sm">End: Node {{ selectedMember.endId }}</p>
              <p class="font-mono text-sm">
                Length: {{ calculateLength(selectedMember).toFixed(2) }} px
              </p>
            </div>
            <button
              @click="deleteSelection"
              class="w-full py-2 bg-red-100 text-red-600 rounded hover:bg-red-200 text-sm font-bold"
            >
              삭제하기
            </button>
          </div>

          <div v-else class="text-sm text-gray-400 text-center mt-10">
            캔버스에서 절점이나 부재를 선택하여 속성을 변경하세요.
          </div>
        </div>

        <div class="p-4 border-t text-xs text-gray-400">
          <p>Tip: Del 키를 눌러 삭제할 수 있습니다.</p>
          <p class="mt-1">Snap: 20px 단위</p>
        </div>
      </aside>

      <!-- 메인 캔버스 영역 -->
      <main
        class="flex-1 relative bg-white grid-bg overflow-hidden cursor-crosshair"
        @mousemove="handleMouseMove"
        @click="handleCanvasClick"
        tabindex="0"
        ref="canvasArea"
      >
        <svg class="w-full h-full block" ref="svgRef">
          <!-- 1. 지지 조건 (Supports) 렌더링 -->
          <g v-for="node in nodes" :key="'sup-' + node.id">
            <!-- Pin Support -->
            <g v-if="node.support === 'pin'" :transform="`translate(${node.x}, ${node.y})`">
              <polygon points="-10,20 10,20 0,5" fill="#94a3b8" stroke="#475569" stroke-width="2" />
              <line x1="-15" y1="22" x2="15" y2="22" stroke="#475569" stroke-width="2" />
            </g>
            <!-- Roller Support -->
            <g v-if="node.support === 'roller'" :transform="`translate(${node.x}, ${node.y})`">
              <circle cx="0" cy="12" r="8" fill="#cbd5e1" stroke="#475569" stroke-width="2" />
              <line x1="-15" y1="22" x2="15" y2="22" stroke="#475569" stroke-width="2" />
            </g>
            <!-- Fixed Support -->
            <g v-if="node.support === 'fixed'" :transform="`translate(${node.x}, ${node.y})`">
              <rect
                x="-15"
                y="5"
                width="30"
                height="10"
                fill="url(#hatch)"
                stroke="#475569"
                stroke-width="2"
              />
            </g>
          </g>

          <!-- 2. 부재 (Members) 렌더링 -->
          <line
            v-for="member in members"
            :key="member.id"
            :x1="getNode(member.startId).x"
            :y1="getNode(member.startId).y"
            :x2="getNode(member.endId).x"
            :y2="getNode(member.endId).y"
            class="member"
            :class="{ selected: selection.type === 'member' && selection.id === member.id }"
            :stroke="
              selection.type === 'member' && selection.id === member.id ? '#ef4444' : '#334155'
            "
            @click.stop="selectMember(member.id)"
          />

          <!-- 드래그 중인 임시 라인 -->
          <line
            v-if="tempLine"
            :x1="tempLine.x1"
            :y1="tempLine.y1"
            :x2="tempLine.x2"
            :y2="tempLine.y2"
            stroke="#94a3b8"
            stroke-width="2"
            stroke-dasharray="5,5"
          />

          <!-- 3. 절점 (Nodes) 렌더링 -->
          <circle
            v-for="node in nodes"
            :key="node.id"
            :cx="node.x"
            :cy="node.y"
            r="6"
            class="node"
            :class="{ selected: selection.type === 'node' && selection.id === node.id }"
            :fill="selection.type === 'node' && selection.id === node.id ? '#ef4444' : '#ffffff'"
            :stroke="selection.type === 'node' && selection.id === node.id ? '#b91c1c' : '#0f172a'"
            stroke-width="3"
            @click.stop="handleNodeClick(node)"
          />

          <!-- 해칭 패턴 정의 -->
          <defs>
            <pattern
              id="hatch"
              width="4"
              height="4"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="4" style="stroke: #475569; stroke-width: 1" />
            </pattern>
          </defs>
        </svg>

        <!-- 모드 안내 메시지 -->
        <div
          class="absolute bottom-4 left-4 bg-white/90 backdrop-blur px-4 py-2 rounded shadow-sm border text-sm text-gray-600 no-select pointer-events-none"
        >
          <span class="font-bold text-blue-600">{{ currentToolLabel }}</span> 모드:
          {{ currentInstruction }}
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
/* 그리드 배경 패턴 */
.grid-bg {
  background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
  background-size: 20px 20px;
}

/* SVG 요소 인터랙션 스타일 */
.node {
  cursor: pointer;
  transition: r 0.2s;
}
.node:hover {
  r: 8;
}

.member {
  stroke-width: 4;
  stroke-linecap: round;
  cursor: pointer;
  transition: stroke 0.2s;
}
.member:hover {
  stroke: #3b82f6; /* blue-500 */
}

/* 선택된 상태 스타일 */
.member.selected {
  stroke: #ef4444; /* red-500 */
}
.node.selected {
  fill: #ef4444;
  stroke: #b91c1c;
}

/* 유틸리티 */
.no-select {
  user-select: none;
}
</style>
