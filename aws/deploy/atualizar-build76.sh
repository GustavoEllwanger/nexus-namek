#!/usr/bin/env bash
set -euo pipefail
umask 077
case ${1:-} in
  --validar|--aplicar) MODE=$1 ;;
  *) echo 'Use --validar ou --aplicar.' >&2; exit 2 ;;
esac

SOURCE=7f790aab21cc22fcde1c110e0877e446e5365da7
RAW=https://raw.githubusercontent.com/swordssmanbalcateia5-sudo/nexus-namek/$SOURCE/aws
for command in curl python3 xargs sha256sum; do command -v "$command" >/dev/null; done
curl -fsS --max-time 5 http://127.0.0.1:4173/api/health |
  python3 -c 'import json,sys; state=json.load(sys.stdin); print("Produção atual:", state.get("build"),flush=True); sys.exit(0 if state.get("ok") is True and state.get("build") in {"nexus-namek-"+str(n) for n in range(70,76)} else "O patch aceita as Builds 70 a 75.")'
PACKAGE=$(mktemp -d "${TMPDIR:-/tmp}/alca-build76-github.XXXXXX")
trap 'rm -rf -- "$PACKAGE"' EXIT
cd "$PACKAGE"
printf '%s\n' "$SOURCE" > COMMIT
cat > files.txt <<'ALCA_PATCH_MANIFEST'
package.json
private/art/ap-aizen-transcendente-shiny.png
private/art/ap-aizen-transcendente.png
private/art/ap-dio-over-heaven-shiny.png
private/art/ap-dio-over-heaven.png
private/art/ap-goku-xeno-limite-rompido-shiny.png
private/art/ap-goku-xeno-limite-rompido.png
private/art/ap-jin-mori-nirvana-shiny.png
private/art/ap-jin-mori-nirvana.png
private/art/ap-jotaro-over-heaven-shiny.png
private/art/ap-jotaro-over-heaven.png
private/art/ap-prime-tenchi-shiny.png
private/art/ap-prime-tenchi.png
private/art/ap-prime-truth-shiny.png
private/art/ap-prime-truth.png
private/art/ap-prime-zeno-shiny.png
private/art/ap-prime-zeno.png
private/art/ap-saitama-eco-do-futuro-shiny.png
private/art/ap-saitama-eco-do-futuro.png
private/art/fx-dio-ancora.png
private/art/fx-dio-carga.png
private/art/fx-dio-contra.png
private/art/fx-dio-fissura.png
private/art/fx-dio-fratura.png
private/art/fx-dio-investida.png
private/art/fx-dio-muda-contato.png
private/art/fx-dio-pulso.png
private/art/fx-dio-relogio.png
private/art/fx-dio-selagem.png
private/art/fx-dio-stand-contrasselo.png
private/art/fx-dio-stand-guarda-fim.png
private/art/fx-dio-stand-guarda.png
private/art/fx-dio-stand-invocacao.png
private/art/fx-dio-stand-muda.png
private/art/fx-dio-stand-punho.png
private/art/fx-dio-stand-recuo.png
private/art/fx-dio-tempo.png
private/art/fx-oh-fist.png
private/art/fx-oh-stand.png
private/art/fx-saitama-area.png
private/art/fx-saitama-carga.png
private/art/fx-saitama-eco.png
private/art/fx-saitama-impacto.png
private/art/fx-saitama-intercepta.png
private/art/fx-saitama-onda-banco.png
private/art/fx-saitama-onda-eco.png
private/art/fx-saitama-onda.png
private/art/fx-xeno-carga.png
private/art/fx-xeno-feixe.png
private/art/fx-xeno-fenda-banco.png
private/art/fx-xeno-fenda.png
private/art/fx-xeno-fragmento.png
private/art/fx-xeno-impacto.png
private/art/fx-xeno-rompimento.png
private/cutscenes/aizen-transcendente.mp4
private/cutscenes/dio-over-heaven.mp4
private/cutscenes/goku-xeno-limite-rompido.mp4
private/cutscenes/jin-mori-nirvana.mp4
private/cutscenes/jotaro-over-heaven.mp4
private/cutscenes/prime_tenchi.mp4
private/cutscenes/prime_truth.mp4
private/cutscenes/prime_zeno.mp4
private/cutscenes/saitama-eco-do-futuro.mp4
public/_headers
public/_worker.js
public/app.js
public/arena-fx.js
public/art/ap-aizen-transcendente-shiny.png
public/art/ap-aizen-transcendente.png
public/art/ap-alphonse-elric-shiny.png
public/art/ap-alphonse-elric.png
public/art/ap-cell-shiny.png
public/art/ap-cell.png
public/art/ap-diavolo-shiny.png
public/art/ap-diavolo.png
public/art/ap-dio-over-heaven-shiny.png
public/art/ap-dio-over-heaven.png
public/art/ap-doflamingo-shiny.png
public/art/ap-doflamingo.png
public/art/ap-funny-valentine-shiny.png
public/art/ap-funny-valentine.png
public/art/ap-goku-xeno-limite-rompido-shiny.png
public/art/ap-goku-xeno-limite-rompido.png
public/art/ap-jin-mori-nirvana-shiny.png
public/art/ap-jin-mori-nirvana.png
public/art/ap-jolyne-shiny.png
public/art/ap-jolyne.png
public/art/ap-jotaro-over-heaven-shiny.png
public/art/ap-jotaro-over-heaven.png
public/art/ap-majin-buu-shiny.png
public/art/ap-majin-buu.png
public/art/ap-marshall-d-teach-shiny.png
public/art/ap-marshall-d-teach.png
public/art/ap-mihawk-shiny.png
public/art/ap-mihawk.png
public/art/ap-obito-uchiha-shiny.png
public/art/ap-obito-uchiha.png
public/art/ap-pain-shiny.png
public/art/ap-pain.png
public/art/ap-prime-tenchi-shiny.png
public/art/ap-prime-tenchi.png
public/art/ap-prime-truth-shiny.png
public/art/ap-prime-truth.png
public/art/ap-prime-zeno-shiny.png
public/art/ap-prime-zeno.png
public/art/ap-roy-mustang-shiny.png
public/art/ap-roy-mustang.png
public/art/ap-saitama-eco-do-futuro-shiny.png
public/art/ap-saitama-eco-do-futuro.png
public/art/ap-sasuke-uchiha-shiny.png
public/art/ap-sasuke-uchiha.png
public/art/ap-tokyo-arima-shiny.png
public/art/ap-tokyo-arima.png
public/art/ap-tokyo-eto-shiny.png
public/art/ap-yoshikage-kira-shiny.png
public/art/ap-yoshikage-kira.png
public/art/mundo15/oh_fist.png
public/art/mundo15/oh_stand.png
public/art/singulares/dio_ancora.png
public/art/singulares/dio_carga.png
public/art/singulares/dio_contra.png
public/art/singulares/dio_fissura.png
public/art/singulares/dio_fratura.png
public/art/singulares/dio_investida.png
public/art/singulares/dio_muda_contato.png
public/art/singulares/dio_pulso.png
public/art/singulares/dio_relogio.png
public/art/singulares/dio_selagem.png
public/art/singulares/dio_stand_contrasselo.png
public/art/singulares/dio_stand_guarda.png
public/art/singulares/dio_stand_guarda_fim.png
public/art/singulares/dio_stand_invocacao.png
public/art/singulares/dio_stand_muda.png
public/art/singulares/dio_stand_punho.png
public/art/singulares/dio_stand_recuo.png
public/art/singulares/dio_tempo.png
public/art/singulares/saitama_area.png
public/art/singulares/saitama_carga.png
public/art/singulares/saitama_eco.png
public/art/singulares/saitama_impacto.png
public/art/singulares/saitama_intercepta.png
public/art/singulares/saitama_onda.png
public/art/singulares/saitama_onda_banco.png
public/art/singulares/saitama_onda_eco.png
public/art/singulares/xeno_carga.png
public/art/singulares/xeno_feixe.png
public/art/singulares/xeno_fenda.png
public/art/singulares/xeno_fenda_banco.png
public/art/singulares/xeno_fragmento.png
public/art/singulares/xeno_impacto.png
public/art/singulares/xeno_rompimento.png
public/build71-fx.js
public/build71-kits.js
public/community.js
public/duel-v8.js
public/duel.js
public/engine.js
public/expedition-rules.js
public/game.js
public/index.html
public/mundo-15-fx.js
public/mundo-15-kits.js
public/private-art.js
public/style.css
public/sw.js
server/expedition.js
server/index.js
server/rare-alerts.js
ALCA_PATCH_MANIFEST
cat > SHA256SUMS <<'ALCA_PATCH_CHECKSUMS'
e7e8a43c2582cab72d463593c2b54b586cfea5dc20c4cc57402a6309840ba660  patch/package.json
ea15b1164d46375bc0ec970f9e30efccfd4eae0dc7c950578550510eca861767  patch/private/art/ap-aizen-transcendente-shiny.png
87ae47f706cf234bd91ae393651d5ec89608914eed563e7f9b7c99c57fc9575c  patch/private/art/ap-aizen-transcendente.png
e8094aa2442ded0cc8f2c9d62bbb000b8a6307b02bb75a4a82a6010b91c9804a  patch/private/art/ap-dio-over-heaven-shiny.png
876b39ce41791c641be93ec94d52fc3f744687aa29df98cae01698b9b338f345  patch/private/art/ap-dio-over-heaven.png
1ef6f88e302fbee81a638670fe2057820f1c5e6e724ddbd6ebb5dfa0c9721b31  patch/private/art/ap-goku-xeno-limite-rompido-shiny.png
4ef368add68144d32b47d0409b8644351e7fdf0055ee1fe4634f363f91977fad  patch/private/art/ap-goku-xeno-limite-rompido.png
2c1b7e31627a0b02f17953fde9b006f394b045b6cde46b05228a8246849283a1  patch/private/art/ap-jin-mori-nirvana-shiny.png
83a63ed3979ce494836cfffe0d991ac1ce4ec9d85eb6aa74e0ccb24697fc405b  patch/private/art/ap-jin-mori-nirvana.png
4b5451daacf7bb6da85789c43ecab51f917d5ce7ed2639f219861e55a06220af  patch/private/art/ap-jotaro-over-heaven-shiny.png
b8073db1cf2979e5d23dc0335b71902ca0bb710adde994903eae7aec87a4e7d7  patch/private/art/ap-jotaro-over-heaven.png
360fb0325170cd2f541668b0201d5fb392f9563cb9975681e1f8be3c06b987c3  patch/private/art/ap-prime-tenchi-shiny.png
e3e00956b99589512f18fd0693719276f97e33de07d112a819e9057ac64352e7  patch/private/art/ap-prime-tenchi.png
50025e4c544f68e492525bb27d3974ed6fa2a19854d3264819efa8cdf6acf616  patch/private/art/ap-prime-truth-shiny.png
a85ff75821548c6d5620063a295cb4de30ccc2a9469a66b45619eb2eaaeb64d4  patch/private/art/ap-prime-truth.png
1453443302d5f8e03f5612a1e255c972bcc64c277287c484e715cc935d89df79  patch/private/art/ap-prime-zeno-shiny.png
dadf6fe058183b0e6cd41483ea02383197784d71db0cb334b8700d1fedf09e66  patch/private/art/ap-prime-zeno.png
d1e9729c976dffcc82be367117a7fcb7cef1a035842833b5e6aeba4e4702efa4  patch/private/art/ap-saitama-eco-do-futuro-shiny.png
b4a5ab8d8dbb0c8688f7b76fe66a2b38e0a438fd4e4e44da868fac3cfa49ae7c  patch/private/art/ap-saitama-eco-do-futuro.png
3dea8dbb33017137288c2f2ea27b58afb9902aa8e38f46a66caab06cbe162255  patch/private/art/fx-dio-ancora.png
0c9646094eb621cf14acd143db7424dd10c6cb292c19ac9edabb8a1602a7884b  patch/private/art/fx-dio-carga.png
a4fd1f1da0e3c736ce8e0285e8ba5678769dfc06dd908868787a3da589e81260  patch/private/art/fx-dio-contra.png
dfd9ebfaf626b89859fc830df8bc4b5c867fdcacfc554c2c7dedc4efc52df43f  patch/private/art/fx-dio-fissura.png
c96f661ca9a4497d80e058f0798b9af362f3e823edf4a5824d60c7bc3ee82332  patch/private/art/fx-dio-fratura.png
8484dfb0cc4e4dd589b0743c7d0b3f6fc0408e5f2905e9e8524e0f9a8542a62b  patch/private/art/fx-dio-investida.png
db1505e1a3bdc879aa4c3382c409685ff1b74735e7101579d63fdb2bf0785dd1  patch/private/art/fx-dio-muda-contato.png
c1b0cd32b787fefb32aa3933cbe13dfd55bf4967dad24592087cf8a6659cf288  patch/private/art/fx-dio-pulso.png
d344a3d0064f40854c010e55307dfd54f32a307abed34046d2d619411827d9c9  patch/private/art/fx-dio-relogio.png
db92eaa385ad0dc65316c650f338ddbe415c81c88878290dd5d57d37ff1213b3  patch/private/art/fx-dio-selagem.png
74996efc380d1880306b7ac6e2a67d2da8c245ce3541255cd6981700f2e03dd5  patch/private/art/fx-dio-stand-contrasselo.png
3bc41f485c34ce62d15872951a416df80e97b902bfb452d569fea4b86776805b  patch/private/art/fx-dio-stand-guarda-fim.png
fda772acaa5fdd81db4448db5781d2328a6298b3811a142cb333824c9fb3a736  patch/private/art/fx-dio-stand-guarda.png
bd143ee99aba269230afb4c983b2b1334f64752846ce2bc4d5da6465ee73807b  patch/private/art/fx-dio-stand-invocacao.png
a1a711c7219796000270c8831c083ad695faa3a141296d3b0b46f54db6340254  patch/private/art/fx-dio-stand-muda.png
b4837e79411cb6071a572c2c63c69252079c6698fd2e75de3301cac61ad9f3fc  patch/private/art/fx-dio-stand-punho.png
29a485774ea459a9a22d9b2c2acc36a905ba321d3cbc8c85af1138d810b6df83  patch/private/art/fx-dio-stand-recuo.png
5864921249e9dd1c34d92108ca2ca76fcb63dae5acff842021209b0a560a73e7  patch/private/art/fx-dio-tempo.png
5d6f8943baf7cac6c35344d3729f36bbf0fa683a27ba4bcccfc0f819b6f17dc6  patch/private/art/fx-oh-fist.png
9b1b9ef906d542d5e7a3fd13427606a578f289db53a5d6d4fc684ba6e84a1cad  patch/private/art/fx-oh-stand.png
cdf1cb970043388659d4db7f0c2393e3a9363d197f0fcb698077d99e5adba202  patch/private/art/fx-saitama-area.png
599f3886c7dd96bc1eabccbcf29bbc523e3c4d3f61a5d05550d91f83138634ac  patch/private/art/fx-saitama-carga.png
ad597c0aaf74af859b577aa43841d79f852225336b29cb6bee2c4a548aa6e148  patch/private/art/fx-saitama-eco.png
49f33a126858c3fa0d13f53151a2207b292d70f06859b3e47602c4d8ce2355b0  patch/private/art/fx-saitama-impacto.png
75c9543e9fabdc8c69f4e916db2b49ec4925b520e48fcb8442bfc640389d5148  patch/private/art/fx-saitama-intercepta.png
89c425b8b6e2645a813830288a8987735d3c7396b1557795dca488988fdf15e8  patch/private/art/fx-saitama-onda-banco.png
1948a9291b136cc0c19b8bc8de2ef4e5066167e977ec63d006549a52e16fe249  patch/private/art/fx-saitama-onda-eco.png
ebb18b27197bf9bbf5178b99b54716c37d5ce05f58290aaa0af192d40c5c0b56  patch/private/art/fx-saitama-onda.png
541369fd90f9a0bfac174550a4ff39cd7ea405c3b03603a0c744dd3707bff7ff  patch/private/art/fx-xeno-carga.png
288101e7544e7808f26097c2362bbd4b86f631bfad54546af62fa80a81356983  patch/private/art/fx-xeno-feixe.png
e0a728debd2d39ffa96f969a7fbd24ccb48c9fca03b73d2914f97d8f8152e97e  patch/private/art/fx-xeno-fenda-banco.png
c42f58e93d90f9380c22bae2d6797c1740a81813a3e99788bfd067d6f2d67c3a  patch/private/art/fx-xeno-fenda.png
f7e676a2f8c8893dc58c41e46d8a5e41ac55e9bb997e35e316e82705d3c63436  patch/private/art/fx-xeno-fragmento.png
84a9e1b9f57cc9608f73505ca0ffcdbc97fd264a0b094fea7cddad8d3cdd7e9d  patch/private/art/fx-xeno-impacto.png
ee1dcade6af50a91294ccb47af84ce56cd8431bed004bc04173e29c845f36428  patch/private/art/fx-xeno-rompimento.png
5babd1a810a38e4d39edbcd03271c4654bc61a2e09d9bc743b9856bd32d3f26a  patch/private/cutscenes/aizen-transcendente.mp4
2ce8390d7e517af637f9becd170f16ae085976f43927b31b0e953e5003b25039  patch/private/cutscenes/dio-over-heaven.mp4
1665217280b652ef5f3b146b07e11e062020a1744528af009b6827d4a0bd61a5  patch/private/cutscenes/goku-xeno-limite-rompido.mp4
bd50ee54c70add477462bb05355a44fb616e9524024258c00e02e13dc4ab1551  patch/private/cutscenes/jin-mori-nirvana.mp4
5916c732bd805cbae25e967f24861ce73352cc58c773a6e7095b0c1fd00a7b5e  patch/private/cutscenes/jotaro-over-heaven.mp4
fbfe56c0fed4326488e15a74e009b81d8f630c60fd48de2a2b55b4e323c2bfdd  patch/private/cutscenes/prime_tenchi.mp4
a71ef711aa6cdfb29ac0dc6515b45e178cdf3cd3d6eeb3e1201cded48e21d12f  patch/private/cutscenes/prime_truth.mp4
2636ec39cc6a59f1f8fdabe4592d057668bb724aea4c2b573539e676d02bdd1b  patch/private/cutscenes/prime_zeno.mp4
3ad0b20455dcf8f04afa20991c9ffdbb4c6fb1c5b4a8988acc47aa55277fdb04  patch/private/cutscenes/saitama-eco-do-futuro.mp4
b1aa241cb131e85e9df16395389e2fcf6294d098d65b1e24f310b11228291084  patch/public/_headers
1078930c165d2eb2fcc8678b893e5600fa7907c33c830efc6dd11dd17bab3638  patch/public/_worker.js
975b1398553e400b27f902d33ca0a499879a0957687f89d922f4456e18022a4f  patch/public/app.js
e856203f4cbd0d872f7f32228d01b89361b3674b313dd00926d27cc930460064  patch/public/arena-fx.js
b6ab2cf0c5f54ab77c09768e0aceab2dd4222f6408cbee4b01015a53e14eb1ec  patch/public/art/ap-alphonse-elric-shiny.png
8d36947200649955401188e98964a1615bdc3f438d9a2fa32be78962e908bbbe  patch/public/art/ap-alphonse-elric.png
abe1796168a677623d0e2609c7671fbdbdd08f50bc65d50d3857a443f86feca4  patch/public/art/ap-cell-shiny.png
a2d46b21a557fa0785ba747cb0c20c2b096595271d126bafe1e6f5cbf9d2dee1  patch/public/art/ap-cell.png
a8fafea877140596fb966ae9bedf3f597f493d5478f946b7a8591e2b6dab9c2a  patch/public/art/ap-diavolo-shiny.png
7a2089aaa3ab1fb21f567ae00fb7be358692a2fd510c178f62ee4cb0d09d46f8  patch/public/art/ap-diavolo.png
85602c008a6fe697f63de2af3f03d6918dd86dc92f7e7a34a7e80d0caf07512a  patch/public/art/ap-doflamingo-shiny.png
5d1dab4210ced80565f50b9f81b069dfe2564b9fc593329a7d2b3a2e5d820841  patch/public/art/ap-doflamingo.png
94d6e09eb132594769415c2f8bbdc8ff4479e7f84985333d1a973d68cd895e90  patch/public/art/ap-funny-valentine-shiny.png
d6de3c837e4990ecb34debf87fa9e6347579d640d182efb3a380a816dd1a5e54  patch/public/art/ap-funny-valentine.png
e522cb1c953648728ebea4fd111058b8674397d82a9959065a4ec0dccbe5ad38  patch/public/art/ap-jolyne-shiny.png
e84309de81eef5a4a2dc953eab6abdcb5e994bcc69cb6b914bed1a9f0bbacc19  patch/public/art/ap-jolyne.png
dd90c65b5449b819d94e7446febafb55895298c8eb5600cd053cfaa4a8450e28  patch/public/art/ap-majin-buu-shiny.png
36d706f942a5afef4c40d173e4fa2cf5f9f4ddbad6d83b9f82b669581c026529  patch/public/art/ap-majin-buu.png
0751c39b86f8d902540c20b44740eb8de93cd235d69c915b0df2cda5fab0ca21  patch/public/art/ap-marshall-d-teach-shiny.png
99b5f816428b7c4497fba050b748b5e9ed5edfc9053d999eb026e0e6362bd80a  patch/public/art/ap-marshall-d-teach.png
060c9e430f9c0c5ff5074804ba1f588c881e28f7a0caf8aa123b84d9fd36213d  patch/public/art/ap-mihawk-shiny.png
5797bf9355ccef3d7817e1f297383327c434969db5ff7b9a8b1496a6670ee645  patch/public/art/ap-mihawk.png
e1242de6d936c176d97c0dffe8667f79a28637c861a8ac837740e38e7e78e9c0  patch/public/art/ap-obito-uchiha-shiny.png
6c6ea11451bca03fb63b7cdbc2d6a53dbb76ada8077d8694bfabaceb76e6a127  patch/public/art/ap-obito-uchiha.png
eb47b93a87a15b01be01811ac2911fe721582902af66f26b41e1e5598076b234  patch/public/art/ap-pain-shiny.png
d1eddf8d91f96a39e382fa63585fa23742b8f52bc63be1ad2bf86ff8ab4697b1  patch/public/art/ap-pain.png
9b2c3df8452e90e053402be0279dfe0e4cba7046fd14316c3e231381ed55ac78  patch/public/art/ap-roy-mustang-shiny.png
c1316f3e0638294a8feb1f513d96a7de84f62e068dbb574c6ff5e1b04053c503  patch/public/art/ap-roy-mustang.png
87bac7530189b6538ee0902d0c40df4be88814457a8c068b1c0b42f0c27ec9bf  patch/public/art/ap-sasuke-uchiha-shiny.png
94b29319901ea91aaf9b4c731c870dab30052b5201fa9b1d64e2c544d7d67629  patch/public/art/ap-sasuke-uchiha.png
01bbd95ce4c1150fbb2419f2b86a5e99deefd0ae05af2153ed78f3e4d23dd234  patch/public/art/ap-tokyo-arima-shiny.png
e826b78f5a47df195b5d1e2c500c63dedded0ec1b95911f3e1ce841e46db9ec2  patch/public/art/ap-tokyo-arima.png
8f901cde6a07a3e114492ecbc3a9e6e7f771a070af464ffb298c412c54a23639  patch/public/art/ap-tokyo-eto-shiny.png
395d4d666322fd8174325b6e0d8812313a1d432314b820878d8eb3a94a84476f  patch/public/art/ap-yoshikage-kira-shiny.png
6ef5df060458859e9e57dc142db7a4231ef0dd3309547d1e3d1592c11330d50e  patch/public/art/ap-yoshikage-kira.png
2d7fbbd5f9e80b8f34c1124b0d2f072dfc414bfd9a260793607f901ad39e1411  patch/public/build71-fx.js
8d20f28419637c5d645b9083159e825246fc3443dbf4c9e68b08d829261d0882  patch/public/build71-kits.js
e6c8c82a8508771bfb7558d4c7e58b785e02e7f9d3629e795ee9639661e95d8c  patch/public/community.js
42898add2dcd7a2f19611eaef17783c6aad6146cb478758efa0953a54f508a2e  patch/public/duel-v8.js
e67b1a9fa00834cbd46b50eaf514f1b80a0ba439ed4774f0b6a2289434b398e1  patch/public/duel.js
d475f0f228e84042bd0026b5cf59a0884ba463dcfa4aa8d153d32122256612a4  patch/public/engine.js
b633307ad87782de3f0de079cc369178ba9edb5f690e0b90618807e2f483af6e  patch/public/expedition-rules.js
0c0912696c40c91a7431ccdd625b5222149b2ff63b60e13e2c8a6aeccfdb826d  patch/public/game.js
a43f02407f2a6764498b11c04e8b0b3c90f8d7c42c56e18298e61ea6f158d7d2  patch/public/index.html
d00ccb10eada7be48bbc0a3dd7f58940cf620daeee2eb17fee3748cfa8fb168c  patch/public/mundo-15-fx.js
1145b3620de8af0291d91dd3365031db189364da96131566e289200ed9356e3a  patch/public/mundo-15-kits.js
942d872f254b756391949842c17b8a644777caa977535e6bf5622983405e6101  patch/public/private-art.js
3fef0e10320a3c66242d2e0c2d86a25b221d5040712d8e1aff2c62d09e161e09  patch/public/style.css
4943cca1f68989e4d3d3b8f830cd748b5b68fd2c6105dd676ef48ff848710185  patch/public/sw.js
cf80941d76e3cf4375b5b6bfbc50f1e29ff30b3aeb178af8aa45535e41024580  patch/server/expedition.js
3b5ff356275e07cf0a864d6195b2f74a461810ad4dd26b9d7ba8ecc08be7bd68  patch/server/index.js
3cb43abb3af4151e80e08b8c97b6e7aae10856dedb8c2d1e55e8af4469cc77a9  patch/server/rare-alerts.js
eb8ae76b3513801994c665a4711386489824489da3b96e494e7d0b13b90db4b4  tests/acoes-forjadas.test.mjs
4a989e953e3a78e333caee062e1b70b9d067c575ccd9daba7bc9ead75c41737d  tests/build71.test.mjs
00d2731adb577f8038ceafd03c19a6442dc54a167f53d97d881d894f4018c3e9  tests/cadastro-ipv6.test.mjs
e4a942b56f151b2374a37c8a30e9c02db93ab3c506e30740661b39c7bda065d3  tests/chefe-sem-limite.test.mjs
25deb47ac4411f7d97a464e44af7fe08bbecfe32ed1a381017a0d29dca9cebd5  tests/chefe.test.mjs
97710814b27188e2c119ecc4f32fe0c4f730d73f726c85e8572d510901376f2e  tests/expedition.test.mjs
14894d22c70437fe6d89a32aca425273616e48feeac7d692aa4baf9888bf9d73  tests/exploration.test.mjs
beaff1d6c1ffd68e815dfded31738ccf9a6f4f9986345aa02531e6106f432912  tests/mundo-15.test.mjs
dd224363b346ccf1db0780e43dd8ee36a784ccac66551c2cc3a42fdda4d3b2e6  tests/mundos-novos.test.mjs
3c272427503c00f2429900da71e25eccfa6b2b38a5b0c1a78c04d4bf30695bf8  tests/node-host.test.mjs
e89a176d202f9925f0a8995d8de24d1af0c73a77b5de5d94bfeebf68f164eaa5  tests/presentes.test.mjs
78673dd66618474f29b21c2e016ae770e1e163f4c33b96df00412460b47be286  tests/private-test-catalog.mjs
762747617dfd427dc440c336076f79773cf57a6c30865e358806160a11ae65d1  tests/rare-alerts.test.mjs
81980ddf2dd0251146264a437b3ba73d12ad6900e4c5e4313e2c834ef5189fa7  tests/rate-limit.test.mjs
796608c098f153a32390b8fec6dfc351f8a2885f485937ee985eda4ed8ab520c  tests/rebalance.test.mjs
155d2bb95efb18b4ad5ef45fd7fefe092a9fa4f4705c93ee69378f9fea16b6ba  tests/recuperacao.test.mjs
3f31af328f97851590d4a8afbe1e55f17fc34c696bc9405c4a7e9f5f7bd5d342  tests/replay-especial.test.mjs
e880fd0d56a542175fead8c0c325e3c4a971166208a76bc6e8128665d26e7bcd  tests/rota-manual.test.mjs
9b8d66be5f48707245142312c540a31da3faa60930731f37fb61f039dfd9ffff  tests/singular.test.mjs
a840a7a2446b36d00b92dc5b8ed137ad5e9473b0bbfe45bf9c2f82296b73f469  tests/traits-segredos.test.mjs
9a462441a5d0fda09203a046c71535d85f50e0f0100f76ac80c32b5398d46e98  tests/venda-raridade.test.mjs
47f98c0d61688fe80b40aaa3418976522e3722380e2519cfd13dfb54b73a7da3  atualizar-ec2.sh
d2069f0ad5d414f7bedb47e475eeabdedab2beae3d53ca114feee632c6e1ab4f  files.txt
91dc9365e7d365343591eff8ab5d28b2164f400dfa3aa0a8ea3d895d0d331355  COMMIT
ALCA_PATCH_CHECKSUMS
cat > atualizar-ec2.sh <<'ALCA_PATCH_INSTALLER'
#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ ${1:-} == --validar || ${1:-} == --aplicar ]]; then
  MODE=$1
else
  echo 'Use ./atualizar-ec2.sh --validar ou ./atualizar-ec2.sh --aplicar.' >&2
  exit 2
fi
PACKAGE=$(cd -- "$(dirname -- "$0")" && pwd -P)
APP=/opt/alca-rng
SERVICE=alca-rng
LOCAL_URL=http://127.0.0.1:4173
if (( EUID != 0 )); then
  exec sudo -- bash "$PACKAGE/atualizar-ec2.sh" "$MODE"
fi
verify_health(){
  local wanted=$1
  curl -fsS --max-time 5 "$LOCAL_URL/api/health" |
    python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") is True and x.get("build")==sys.argv[1],x; print(x["build"])' "$wanted"
}
exec 9>/run/lock/alca-rng-update.lock
flock -n 9
cd "$PACKAGE"
sha256sum --quiet -c SHA256SUMS
[[ $(systemctl show "$SERVICE" -p WorkingDirectory --value) == "$APP" ]]
systemctl is-active --quiet "$SERVICE"
[[ -f $APP/.env ]]
OLD=$(curl -fsS --max-time 5 "$LOCAL_URL/api/health" | python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") is True and x.get("build") in ("nexus-namek-70","nexus-namek-71","nexus-namek-72","nexus-namek-73","nexus-namek-74","nexus-namek-75"),x; print(x["build"])')
echo "Produção atual: $OLD"
echo "Commit preparado: $(cat COMMIT)"
PID=$(systemctl show "$SERVICE" -p MainPID --value)
[[ $PID -gt 0 ]]
NODE=$(readlink -f "/proc/$PID/exe")
# Match the running service even when the SSH account cannot read its files.
read -r SERVICE_UID SERVICE_GID SERVICE_GROUPS < <(awk '
  /^Uid:/ { uid=$3 }
  /^Gid:/ { gid=$3 }
  /^Groups:/ { for(i=2;i<=NF;i++) groups=groups (i==2?"":",") $i }
  END { print uid, gid, groups }
' "/proc/$PID/status")
[[ $SERVICE_UID =~ ^[0-9]+$ && $SERVICE_GID =~ ^[0-9]+$ ]]
credentials=(--reuid "$SERVICE_UID" --regid "$SERVICE_GID")
if [[ -n $SERVICE_GROUPS ]]; then
  credentials+=(--groups "$SERVICE_GROUPS")
else
  credentials+=(--clear-groups)
fi
[[ $("$NODE" -p "process.versions.node.split('.')[0]") == 24 ]]
STAGE=$(mktemp -d /opt/.alca-rng-76.XXXXXX)
changing=0
stopped=0
backup=
cleanup(){
  local result=$?
  trap - EXIT
  if (( result != 0 )); then
    if (( changing )); then
      bash "$backup/rollback.sh" || echo "Rollback incompleto. Veja $backup." >&2
    elif (( stopped )); then
      systemctl start "$SERVICE" || echo "Confira o serviço $SERVICE." >&2
    fi
  fi
  rm -rf -- "$STAGE"
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
chmod 0755 "$STAGE"
cp -al -- "$APP/public" "$APP/server" "$STAGE/"
cp -a -- tests "$STAGE/"
find "$STAGE/tests" -type d -exec chmod 0755 {} +
find "$STAGE/tests" -type f -exec chmod 0644 {} +
while IFS= read -r relative; do
  [[ $relative =~ ^(public/[a-zA-Z0-9_./-]+|server/[a-zA-Z0-9_./-]+|private/cutscenes/[a-z0-9_-]+\.mp4|private/art/[a-z0-9-]+\.png|package\.json)$ ]]
  [[ $relative != *..* ]]
  [[ $(realpath -m -- "$APP/$(dirname -- "$relative")")/ == "$APP/"* ]]
  install -d -m 0755 -- "$(dirname -- "$STAGE/$relative")"
  if [[ -f $PACKAGE/patch/$relative && ! -L $PACKAGE/patch/$relative ]]; then
    cp --reflink=auto --remove-destination -- "$PACKAGE/patch/$relative" "$STAGE/$relative"
    chmod 0644 "$STAGE/$relative"
  else
    [[ $relative == public/art/* ]]
    rm -f -- "$STAGE/$relative"
  fi
done < files.txt
echo 'Validando a Build 76 com o jogo rodando…'
(
  cd "$STAGE"
  setpriv "${credentials[@]}" env -i PATH=/usr/local/bin:/usr/bin:/bin LANG=C.UTF-8 NODE_OPTIONS=--max-old-space-size=128 \
    timeout --kill-after=10s 4m "$NODE" --test --test-isolation=none --test-concurrency=1 \
    --test-timeout=60000 tests/*.test.mjs
)
if [[ $MODE == --validar ]]; then echo 'Build 76 validada.'; exit 0; fi
DB=$(cd "$APP" && env -i "$NODE" --env-file="$APP/.env" - "$PID" <<'JS'
const {readFileSync,readdirSync,readlinkSync,realpathSync}=require('node:fs');
const proc='/proc/'+process.argv[2];
const inherited=readFileSync(proc+'/environ','utf8').split('\0').find(s=>s.startsWith('ALCA_DB='));
const path=realpathSync((inherited?inherited.slice(8):process.env.ALCA_DB)||'data/alca.sqlite');
const open=readdirSync(proc+'/fd').some(fd=>{
  try{return readlinkSync(proc+'/fd/'+fd)===path;}catch{return false;}
});
if(!open)throw Error('O caminho do SQLite não coincide com o arquivo aberto pelo serviço.');
console.log(path);
JS
)
case "$DB" in "$APP/public/"*|"$APP/server/"*|"$APP/private/"*) exit 1;; esac
[[ $(systemctl show "$SERVICE" -p MainPID --value) == "$PID" ]]
verify_health "$OLD" >/dev/null
install -d -m 0700 /var/backups/alca-rng
backup=$(mktemp -d /var/backups/alca-rng/pre-76.XXXXXX)
cp -- files.txt "$backup/files.txt"
printf '%s\n' "$DB" > "$backup/db-path"
printf '%s\n' "$OLD" > "$backup/versao-anterior"
cat > "$backup/rollback.sh" <<'ROLLBACK'
#!/usr/bin/env bash
set -euo pipefail
umask 077
APP=/opt/alca-rng
BACKUP=$(cd -- "$(dirname -- "$0")" && pwd -P)
[[ -f "$BACKUP/.pronto" ]]
DB=$(cat "$BACKUP/db-path")
SAVED=$(mktemp -d "$BACKUP/estado-substituido.XXXXXX")
systemctl stop alca-rng
while IFS= read -r path; do
  if [[ -e $BACKUP/code/$path || -L $BACKUP/code/$path ]]; then
    cp -a --remove-destination -- "$BACKUP/code/$path" "$APP/$path"
  else
    rm -f -- "$APP/$path"
  fi
done < "$BACKUP/files.txt"
for file in "$DB" "$DB-wal" "$DB-shm" "$DB-journal"; do
  if [[ -e $file ]]; then mv -- "$file" "$SAVED/"; fi
done
cp -a -- "$BACKUP/alca.sqlite" "$DB"
systemctl start alca-rng
curl -fsS --retry 10 --retry-connrefused --max-time 5 http://127.0.0.1:4173/api/health |
  python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") and x.get("build")==sys.argv[1],x; print(x)' "$(cat "$BACKUP/versao-anterior")"
ROLLBACK
chmod 0700 "$backup/rollback.sh"
echo "Backup: $backup"
stopped=1
systemctl stop "$SERVICE"
while IFS= read -r path; do
  if [[ -e $APP/$path || -L $APP/$path ]]; then
    mkdir -p -- "$(dirname -- "$backup/code/$path")"
    cp -a -- "$APP/$path" "$backup/code/$path"
  fi
done < "$backup/files.txt"
python3 - "$DB" "$backup/alca.sqlite" <<'PY'
import sqlite3, sys
from pathlib import Path
with sqlite3.connect(Path(sys.argv[1]).as_uri()+'?mode=ro', uri=True) as source:
    with sqlite3.connect(sys.argv[2]) as target:
        source.backup(target)
        if target.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:
            raise SystemExit('A verificação do backup SQLite falhou.')
PY
chown --reference="$DB" "$backup/alca.sqlite"
chmod --reference="$DB" "$backup/alca.sqlite"
touch "$backup/.pronto"
changing=1
while IFS= read -r path; do
  dest="$APP/$path"
  if [[ ! -f "$STAGE/$path" ]]; then rm -f -- "$dest"; continue; fi
  if [[ ! -d $(dirname -- "$dest") ]]; then install -d -m 0755 -- "$(dirname -- "$dest")"; fi
  temp=$(mktemp -- "$dest.update.XXXXXX")
  install -m 0644 -- "$STAGE/$path" "$temp"
  mv -fT -- "$temp" "$dest"
done < "$backup/files.txt"
systemctl start "$SERVICE"
curl -fsS --retry 10 --retry-connrefused --max-time 5 "$LOCAL_URL/api/health" |
  python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") and x.get("build")=="nexus-namek-76",x; print(x)'
curl -fsS --max-time 5 "$LOCAL_URL/api/discoveries" >/dev/null
for path in art/ap-jotaro-over-heaven.png api/private-art/ap-jotaro-over-heaven art/ap-dio-over-heaven.png api/private-art/ap-dio-over-heaven api/prime-video/prime_zeno _worker.js; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "$LOCAL_URL/$path")" = 404
done
changing=0
stopped=0
echo "Build 76 ativa. Rollback: sudo bash $backup/rollback.sh"
ALCA_PATCH_INSTALLER

echo "Baixando os arquivos da Build 76 pelo GitHub ($SOURCE)…"
export RAW
awk '$2 ~ /^(patch|tests)\// {print $2}' SHA256SUMS |
  xargs -r -P 6 -n 1 bash -e -c '
    output=$1
    source_path=${output#patch/}
    mkdir -p -- "$(dirname -- "$output")"
    curl -fSs --retry 3 --retry-connrefused --connect-timeout 10 --max-time 90 \
      "$RAW/$source_path" -o "$output"
  ' _
sha256sum --quiet -c SHA256SUMS
bash atualizar-ec2.sh "$MODE"
