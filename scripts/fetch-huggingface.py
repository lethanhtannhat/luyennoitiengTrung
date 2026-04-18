#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fetch sentences from Hugging Face swaption2009 dataset.
Run: python scripts/fetch-huggingface.py
"""

import json
import io
import sys
import re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from datasets import load_dataset

def clean_pinyin(pinyin: str) -> str:
    """Remove numbers from pinyin (nu1 -> nu)."""
    return re.sub(r'(\d+)', '', pinyin)

def parse_sentences(ds, total_rows: int) -> dict:
    """Parse dataset - mỗi 5 rows = 1 câu."""
    sentences_by_level = {str(i): [] for i in range(1, 7)}
    idx = 0
    
    while idx + 4 < total_rows:
        try:
            english = ds[idx]['text'].replace('english: ', '').strip()
            hsk = ds[idx + 1]['text'].replace('hsk: ', '').strip()
            mandarin = ds[idx + 2]['text'].replace('mandarin: ', '').strip()
            pinyin_raw = ds[idx + 3]['text'].replace('pinyin: ', '').strip()
            
            # Skip separator
            if '--' in english or '--' in mandarin:
                idx += 5
                continue
            
            # Validate
            if mandarin and hsk.isdigit():
                level = min(int(hsk), 6)
                level_key = str(level)
                pinyin = clean_pinyin(pinyin_raw)
                
                sentences_by_level[level_key].append({
                    'text': mandarin,
                    'pinyin': pinyin,
                    'translation': english
                })
        except:
            pass
        
        idx += 5
    
    return sentences_by_level

def fetch_sentences(output_file: str = "src/data/sentences.json"):
    """Fetch sentences from Hugging Face."""
    print("Loading swaption2009/20k-en-zh-translation-pinyin-hsk...")
    
    try:
        ds = load_dataset('swaption2009/20k-en-zh-translation-pinyin-hsk', split='train')
        total = len(ds)
        print(f"Total raw rows: {total}")
        
        sentences_by_level = parse_sentences(ds, total)
        
        total_sentences = sum(len(v) for v in sentences_by_level.values())
        
        result = {
            "metadata": {
                "version": "1.0",
                "source": "Hugging Face (swaption2009/20k-en-zh-translation-pinyin-hsk)",
                "description": "Chinese sentences with pinyin and translation",
                "totalSentences": total_sentences,
                "downloadedAt": "2026-04-18"
            },
            "sentencesByLevel": sentences_by_level
        }
        
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        
        print(f"Done! Saved {total_sentences} sentences")
        for level, sentences in sorted(sentences_by_level.items()):
            print(f"  HSK {level}: {len(sentences)} sentences")
        
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    fetch_sentences()