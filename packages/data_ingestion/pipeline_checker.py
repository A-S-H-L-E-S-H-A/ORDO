#!/usr/bin/env python
"""Check if pipeline.py has a main entry point."""

with open(r'C:\\Users\\SangeethaDola\\Project\\ORDO\\packages\\data_ingestion\\pipeline.py', 'r', errors='replace') as f:
    content = f.read()

# Check if there's an if __name__ == '__main__' block
if 'if __name__' in content:
    print('=== __main__ block found ===')
    idx = content.find('if __name__')
    print(content[idx:idx+500])
else:
    print('NO __main__ block found in pipeline.py')
    print()
    print('The file runs as a module but has no entry point to execute run_first_page()')
    print()
    print('Last 200 chars of file:')
    print(content[-200:])

# Also check for __all__
if '__all__' in content:
    print()
    print('=== __all__ defined ===')
    idx = content.find('__all__')
    print(content[idx:idx+200])
else:
    print()
    print('No __all__ defined')
