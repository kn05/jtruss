FROM julia:latest

WORKDIR /app
COPY *.toml ./

RUN julia -e 'import Pkg; Pkg.activate("."); Pkg.add(["HTTP", "JSON3"])'
COPY ./src ./src
EXPOSE 8000

CMD ["julia", "--project=.", "src/main.jl"]