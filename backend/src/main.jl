using HTTP
using JSON3

# CORS 헤더: 다른 포트의 프론트엔드(Vue)가 API를 호출할 수 있도록 허용
const CORS_HEADERS = [
    "Access-Control-Allow-Origin" => "*",
    "Access-Control-Allow-Methods" => "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers" => "Content-Type",
]

# API 라우터 설정
const ROUTER = HTTP.Router()

function get_data(req::HTTP.Request)
    body = Dict("message" => "Hello from Julia Backend!", "timestamp" => time())
    return HTTP.Response(200, CORS_HEADERS, JSON3.write(body))
end

# OPTIONS 요청 핸들러 (CORS Preflight)
function options_handler(req::HTTP.Request)
    return HTTP.Response(204, CORS_HEADERS)
end

HTTP.register!(ROUTER, "GET", "/api/data", get_data)
HTTP.register!(ROUTER, "OPTIONS", "/*", options_handler) # 모든 OPTIONS 요청 처리

println("Julia server listening on http://0.0.0.0:8000")
HTTP.serve(ROUTER, "0.0.0.0", 8000)