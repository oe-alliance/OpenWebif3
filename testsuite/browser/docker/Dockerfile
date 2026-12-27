# enigma2 image with everything OpenWebif needs. The plugin itself is mounted, see compose.yaml.
FROM ghcr.io/openatv/enigma2-testenv/enigma2-testenv:latest

RUN apt-get update -qq && apt-get install -y -qq faketime curl
RUN pip3 install --break-system-packages jinja2 pyOpenSSL

COPY sitecustomize.py /usr/local/lib/fakesleep/
COPY autotimer.xml epgrefresh.xml /config/
COPY start.sh /start.sh
CMD ["bash", "/start.sh"]
