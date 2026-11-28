# Alca RNG · Build 61 para AWS

| Pasta | Conteúdo |
| --- | --- |
| [`public/`](public/) | Interface, lógica do jogo e artes |
| [`server/`](server/) | Servidor Node.js, armazenamento SQLite e importador do D1 |
| [`deploy/`](deploy/) | Modelos de configuração do Caddy e do systemd |
| [`tests/`](tests/) | Testes do servidor e do jogo |

Com Node.js 24, rode `npm start` nesta pasta e abra `http://localhost:4173/`. Para testar a build, rode `npm test`.

[Guia de instalação na EC2](INSTALAR-NODE.md)
