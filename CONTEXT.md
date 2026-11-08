# Brave New Org site

The marketing site and CMS for Brave New Org: Payload content in MongoDB, media
files in Vercel Blob, served by one Next.js app. This glossary names the
concepts the code and the docs share; it holds no implementation detail.

## Language

### Content and media

**Media document**:
The CMS record for one uploaded image: its alt text, focal point and the
filenames of its original and generated sizes.
_Avoid_: image record, upload, attachment

**Media file**:
One stored image file, either an original or a generated size. A media
document references several media files.
_Avoid_: blob, asset, object

**Blob store**:
The Vercel Blob bucket that holds the media files for one environment.
Each environment has its own.
_Avoid_: bucket, CDN, storage

### Backups

**Database backup**:
A restorable copy of the one Payload database the configured connection names,
labelled by that database's name, never by an environment.
_Avoid_: dump, export, snapshot

**Media backup**:
An archive of every media file in one blob store, with a manifest of what it
holds. It is a copy of the store, not of the media documents.
_Avoid_: image backup, blob dump, asset export

**Site backup**:
A database backup and a media backup taken together. Neither alone restores
the site: the documents name the files and the files have no meaning without
the documents.
_Avoid_: full backup, complete backup

**Incomplete media backup**:
A media backup from a run in which at least one media file could not be
fetched. It is kept, marked as incomplete in its name and manifest, and never
counts as a media backup.
_Avoid_: partial backup, failed backup

**Restore rehearsal**:
Restoring a database backup into a local database to prove the backup can be
read. A backup that has never been rehearsed is unverified.
_Avoid_: test restore, dry run

### Header

**Hairline**:
The 1px rule in the on-navy outline colour that closes the header.
_Avoid_: Separator, divider, border

**Frosted strip**:
The 1rem band below the hairline through which content scrolling behind the
header shows, blurred and faintly tinted navy.
_Avoid_: Scroll peek, header veil, blur
