<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

// 백엔드에서 받은 메시지를 저장할 변수
const welcomeMessage = ref('백엔드 서버에 연결 중...')

// 컴포넌트가 화면에 로드되면 자동으로 실행됩니다.
onMounted(async () => {
  try {
    const response = await axios.get('/api/data')
    
    // 성공적으로 응답을 받으면 message 값을 변수에 저장합니다.
    welcomeMessage.value = response.data.message

  } catch (error) {
    console.error('백엔드 API 호출 중 에러 발생:', error)
    welcomeMessage.value = '백엔드 연결에 실패했습니다.'
  }
})
</script>

<template>
  <main>
    <h1>프론트엔드 페이지</h1>
    
    <div class="backend-response">
      <h2>백엔드로부터 받은 환영 메시지:</h2>
      <p>{{ welcomeMessage }}</p>
    </div>
  </main>
</template>

<style scoped>
.backend-response {
  margin-top: 20px;
  padding: 1rem;
  background-color: #f0f0f0;
  border-radius: 8px;
  border: 1px solid #ddd;
}
p {
  font-weight: bold;
  color: #2c3e50;
}
</style>