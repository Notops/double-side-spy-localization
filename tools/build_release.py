"""Build standalone Russian and English mod ZIPs from the checked-in source."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
PAIR = re.compile(r'^\s*("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*"),?\s*$', re.M)
HAN = re.compile(r'[\u3400-\u9fff]')


def write_json(path, value):
    path.write_bytes((json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))


def localize_english(stage, memory):
    ui_file = stage / 'mod/ru.js'
    ui = ui_file.read_text(encoding='utf-8')
    start = ui.index('  const DICT = ')
    end = ui.index('\n  };', start) + len('\n  };')
    dictionary = {json.loads(k): memory['zh-CN:' + json.loads(k)] for k, _ in PAIR.findall(ui[start:end])}
    ui = ui[:start] + '  const DICT = ' + json.dumps(dictionary, ensure_ascii=False, indent=2) + ';' + ui[end:]
    ui = ui.replace('Russian UI mod', 'English UI mod').replace('Фу Чжитун', 'Fu Zhitong')
    ui = ui.replace('Версия: ', 'Version: ').replace('Нажмите, чтобы продолжить (', 'Click anywhere to continue (').replace(" + ' с)'", " + 's)'")
    ui = ui.replace("  function translateCore(s)", "  const translatedValues = new Set(Object.values(DICT));\n\n  function translateCore(s)")
    ui = ui.replace(r'/[А-Яа-яЁё]/.test(now)', 'now !== old || translatedValues.has(now.trim())')
    ui_file.write_bytes(ui.encode('utf-8'))

    for path in (stage / 'mod/subs').glob('*.json'):
        doc = json.loads(path.read_text(encoding='utf-8-sig'))
        for cue in doc['cues']:
            original = cue['ru']
            if isinstance(original, list):
                translation = [memory['ru:' + line] for line in original]
            elif HAN.search(cue['zh']):
                translation = memory['zh-CN:' + cue['zh']]
            else:
                translation = memory['ru:' + original]
            cue['ru'] = translation
        write_json(path, doc)


def build(output, language, version):
    name = f'Double-Side-Spy-{language.upper()}-Mod-{version}'
    with TemporaryDirectory(dir=output) as temp:
        stage = Path(temp) / name
        (stage / 'mod').mkdir(parents=True)
        (stage / 'installer').mkdir()
        (stage / 'tools').mkdir()
        for item in ('VERSION', 'README.md', 'mod/ru.js', 'mod/ru-subs.js',
                     'installer/install.bat', 'installer/install.ps1',
                     'installer/uninstall.bat', 'installer/uninstall.ps1',
                     'tools/validate_subs.mjs'):
            shutil.copyfile(ROOT / item, stage / item)
        shutil.copytree(ROOT / 'mod/subs', stage / 'mod/subs', ignore=shutil.ignore_patterns('*~'))
        readme = stage / 'README.md'
        text = readme.read_text(encoding='utf-8')
        text = '\n'.join(line for line in text.split('\n')
                         if not line.startswith(('- `docs/', '- `data/')))
        if language == 'en':
            memory = json.loads((ROOT/'data/translations.en.json').read_text(encoding='utf-8'))
            localize_english(stage, memory)
            text = text.replace('Russian', 'English')
            text = text.replace('## Install', 'The English text was machine-translated and may contain wording or terminology errors.\n\n## Install', 1)
        readme.write_bytes(text.encode('utf-8'))
        return Path(shutil.make_archive(str(output / name), 'zip', temp, name))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    output = parser.parse_args().output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    version = (ROOT / 'VERSION').read_text(encoding='utf-8').strip()
    archives = [build(output, language, version) for language in ('ru', 'en')]
    (output/'SHA256SUMS.txt').write_bytes(''.join(
        f'{hashlib.file_digest(archive.open("rb"), "sha256").hexdigest()}  {archive.name}\n'
        for archive in archives
    ).encode('ascii'))


if __name__ == '__main__':
    main()
