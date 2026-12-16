import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import batch_factcheck_from_pdf as batch


class BatchFactcheckFunctionTableTest(unittest.TestCase):
    def test_flattened_function_table_stays_unchecked(self):
        # PDF の文字層では表のセルが別々の行になる。
        pdf_text = (
            'Function Table\nOE\nA\nY\nL\nH\nH\nH\nX\nZ\n\nA Y\nH L\n'
            'Absolute maximum ratings\nSupply voltage 7 V\nInput voltage 7 V\n'
            'Output current 35 mA\nStorage temperature 150 C\n'
        )
        function_item = '- [ ] **真理値表/機能表**（イネーブル極性含む）\n'
        content = '## ファクトチェック（一次資料）\n' + function_item + '- [ ] **絶対最大定格/推奨動作条件**\n'

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            md = root / '74x244.md'
            md.write_text(content, encoding='utf-8')
            overview = root / 'overview'
            overview.mkdir()
            (overview / '7400_series_ic_overview.json').write_text(
                json.dumps([{'PartNumber': '74x244', 'Description': 'Octal buffer, non-inverting'}]),
                encoding='utf-8',
            )
            with (
                patch.object(batch, 'REPO_ROOT', root),
                patch.object(batch, 'load_history', return_value={'74x244': ['SN74HC244N']}),
                patch.object(batch, 'build_local_pdf_index', return_value={'SN74HC244': root / 'SN74HC244.PDF'}),
                patch.object(batch, 'extract_page_texts', return_value=[pdf_text]),
                patch.object(batch, 'iter_cheatsheet_files', return_value=[(md, '74x244', '01_buffers_inverters')]),
                patch('sys.argv', ['batch_factcheck_from_pdf.py', '--part', '74x244']),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                batch.main()

            updated = md.read_text(encoding='utf-8')
            self.assertIn(function_item, updated)
            self.assertNotIn('（インバータ）', updated)
            self.assertIn('- [x] **絶対最大定格/推奨動作条件**', updated)
