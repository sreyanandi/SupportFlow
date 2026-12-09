import tempfile
import unittest
import sqlite3
from pathlib import Path
from contextlib import closing
from ownership_backup import snapshot, drill, digest

class BackupTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.source = self.root / 'live.db'
        with closing(sqlite3.connect(self.source)) as db, db:
            db.execute('CREATE TABLE scope(name TEXT PRIMARY KEY)')
            db.execute('CREATE TABLE owner(ticket TEXT PRIMARY KEY, uid TEXT NOT NULL)')
            db.execute('INSERT INTO scope VALUES (?)', ('test|test',))
            db.execute('INSERT INTO owner VALUES (?,?)', ('SF-0123456789ABCDEF', 'testuid'))
        self.dest = self.root / 'backup'
    def test_backup_drill(self):
        before = digest(self.source)
        self.assertEqual(snapshot(self.source,self.dest)['owners'],1)
        self.assertEqual(drill(self.dest,self.root/'drill')['owners'],1)
        self.assertEqual(digest(self.source),before)
    def test_no_overwrite(self):
        snapshot(self.source,self.dest)
        with self.assertRaises(FileExistsError): snapshot(self.source,self.dest)
    def test_missing_source(self):
        with self.assertRaises(ValueError): snapshot(self.root/'missing',self.dest)
        self.assertFalse(self.dest.exists())
    def test_tamper(self):
        snapshot(self.source,self.dest)
        with (self.dest/'ownership.sqlite3').open('ab') as f: f.write(b'x')
        with self.assertRaises(ValueError): drill(self.dest,self.root/'drill')
    def test_wal_snapshot(self):
        with closing(sqlite3.connect(self.source)) as db:
            db.execute('PRAGMA journal_mode=WAL')
            db.execute('INSERT INTO owner VALUES (?,?)', ('SF-0123456789ABCDE0','testuid2'))
            db.commit()
            self.assertEqual(snapshot(self.source,self.dest)['owners'],2)
    def test_wrong_schema(self):
        bad=self.root/'bad.db'
        with closing(sqlite3.connect(bad)) as db,db: db.execute('CREATE TABLE other(a)')
        with self.assertRaises(sqlite3.Error): snapshot(bad,self.dest)
        self.assertFalse((self.dest/'manifest.json').exists())
if __name__=='__main__': unittest.main()
