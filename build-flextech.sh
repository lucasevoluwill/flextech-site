#!/usr/bin/env bash
# Executar na raiz limpa com FlexTech V5 de produção (Etapa 16) e _headers da implantação auditada.
set -euo pipefail
if [[ -e _site || -L _site ]]; then
  echo "Use uma área limpa sem _site preexistente." >&2
  exit 1
fi
mkdir _site
while read -r digest file; do
  [[ -f "$file" && ! -L "$file" ]] || { echo "Arquivo ausente ou link: $file" >&2; exit 1; }
  mkdir -p "_site/$(dirname "$file")"
  cp "$file" "_site/$file"
  printf '%s  %s\n' "$digest" "_site/$file" | sha256sum -c -
done <<'FILES'
261c53ac523761940c0c38d3d8fa5949010f50e2ca51d46b52cd4d5dd3fcfbac  _headers
836c0fc37d56e79e5d773d0f584ffc91f871a427bf4b4c4f9d91120989a07468  assets/copper-360/joelheira-flextech-360-loop.mp4
cbfed0cbedc8a13ed0325304141235b2659b566e562e276efb9fdbb99150031a  assets/copper-360/joelheira-flextech-360-palco-cobre.mp4
2f073efa41c84f2a72f72ba49c180cc25af3c8cf40ba90427cfb0aabdbf58e44  assets/copper-360/palco-arraste-46.jpg
5abfaffa03fc08df0c9e31ea5a733f65526e46f19cbbe3a760e53b3d9479039b  assets/guia/medicao-joelho.webp
9357de69fd38638eb3c094ab3b40d619dc80b2f62c27a4bff7aca683e6cb019d  assets/Logo/flextech-logo-white.svg
c7cf67f4aa059ecbdaebb6d0a425ee131ea9b0dff51db9476ed9d195c5bbd160  assets/model.webp
c7cf67f4aa059ecbdaebb6d0a425ee131ea9b0dff51db9476ed9d195c5bbd160  assets/Produto/produto-preço.webp
6dd1752bd440c8d94fc9a23f2fb9ec8eb9c7dbbd622d78b9756f8a5574e3db5c  assets/v6/bonus-cover-192.webp
c628c4db224dd4185b9d483c5f1ccfede28b58cc08f11a00d4a438984dc77075  assets/v6/bonus-cover-288.webp
448fcb91d00268aa6d703dadd7b5e1e48480e5e63a01529a3b2e32c71f7ef88c  assets/v6/edge-detail-480.webp
cd8b984f4d3d91ed74bad9c41ddf4c73f21e784f4bbed39aafd382993ececb77  assets/v6/edge-detail-640.webp
ae2d24c69d29b6f5a79fd5b7a1a8ffcc0cd2dfaa319ab64f61be21beaeb176ce  assets/v6/flexibility-480.webp
7e9c568488b5635ad4b86345703f65663483d224cf8e584714608bc360254945  assets/v6/flexibility-800.webp
8af430d9a1afa5a4ab2128ba83e8ee73235a04bf37ed347d1e0a44005fbd9b37  assets/v6/front-back-480.webp
ffe451d6734eca66aa3c63330661ffe5784e35896f6dc84037a531c668dd9b7f  assets/v6/front-back-800.webp
6c8b59c011ac1ed8c004efa1356af7da4c52ba9d3a6429cdc7082cc14ebd744f  assets/v6/poster-480.webp
2e94835339b8cd733f4d8717c43e7a8c78d18385c75008449253d044cee9f71c  assets/v6/video-product-optimized.mp4
6f9f63e618217e6420ce41d3c6bd29d2280f6233af36f9bb79f5444fecd14b37  assets/v61/passos-480.webp
63301e402cfcf7e2bf287baa70c37eff2b978f34abda06a5b33271c919077262  assets/v61/passos-800.webp
d837553f57745b64ba8a07be968e3902c27bbc4e9616cfa50c2cd71e352cc5e4  assets/v7/flextech-fundo-01-minimalista.webp
976714629413dbb7295e4340ada7115d7e99a6e2d2508ff2598c84799ddc61c1  assets/v7/flextech-fundo-02-copper-waves.webp
99d4c59f3fa1c804247cd1f52bc8c4a98c38ddf918ec94f1ad5fc015c82aaeee  assets/v7/flextech-fundo-03-tech-fabric.webp
e2d81630bd4b3e40f8f23bf4fdae57fae91b4521a4d161dbb7ef78d4efb51780  css/styles.css
17c6dcab3a933152a502fe0cda574c73366b18bb42fa3056a1a0cccc3a576a34  css/v5.css
b6bf5d4664df9d2e4840eca0c8db7ba792de3ad10cf31dd0183300331d3ab536  favicon.ico
0491fa3a45ebeb40e107815478042b11f232685ffecd0d32dbb530d757a578c9  favicon.svg
c3c4773ce8082b0a7edc407e28194f18033d93fa311b0812d20caac538f89762  index.html
6304e74fe518564a9ed75a5e0b12dc10257f0aa58439b37cbd20330d242d126c  js/consent.js
6f8e52e8e8fa3137c4ff9e2f19188b97614eae2f41c6fcdb3148d588c3387ce9  js/product-data.js
29d0a58f3714a19e29fe60007828a88aa82020a24ad02b2f7d23e2e0e59fa06a  js/size-logic.js
a71a98edbcb0641e75d73645b569583b830d231153b3431fc7894591a0f548ff  js/v5.js
5f6abbe6bc8b955570691638e707c453415506192d29ddfcedffa3bd817740bc  privacidade.html
178db673f37f939555a00cfea13d341b8e9b8da7610359d1a1c2156872afa624  sitemap.xml
FILES
test "$(find _site -type f | wc -l)" -eq 34
