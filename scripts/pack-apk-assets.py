"""Pack classes.dex and assets/www/* into an APK using strict POSIX forward slashes."""
import sys
import zipfile
from pathlib import Path


def main():
    if len(sys.argv) != 4:
        print("Usage: pack-apk-assets.py <base.apk> <classes.dex> <www_dir>", file=sys.stderr)
        sys.exit(2)

    apk_path = Path(sys.argv[1])
    dex_path = Path(sys.argv[2])
    www_dir = Path(sys.argv[3])

    if not apk_path.is_file():
        raise FileNotFoundError(f"APK not found: {apk_path}")
    if not dex_path.is_file():
        raise FileNotFoundError(f"DEX not found: {dex_path}")
    if not (www_dir / "index.html").is_file():
        raise FileNotFoundError(f"index.html not found in: {www_dir}")

    tmp_path = apk_path.with_suffix(".tmp.apk")
    with zipfile.ZipFile(apk_path, "r") as zin, zipfile.ZipFile(tmp_path, "w") as zout:
        for item in zin.infolist():
            clean_name = item.filename.replace("\\", "/")
            if clean_name == "classes.dex" or clean_name.startswith("assets/www/"):
                continue
            data = zin.read(item.filename)
            new_info = zipfile.ZipInfo(clean_name, date_time=item.date_time)
            new_info.compress_type = item.compress_type
            new_info.external_attr = item.external_attr
            zout.writestr(new_info, data, compress_type=item.compress_type)

        zout.write(dex_path, "classes.dex", compress_type=zipfile.ZIP_DEFLATED)

        added = []
        for file_path in sorted(www_dir.rglob("*")):
            if not file_path.is_file():
                continue
            rel_posix = file_path.relative_to(www_dir).as_posix()
            arcname = f"assets/www/{rel_posix}"
            assert "\\" not in arcname, f"Backslash detected in arcname: {arcname}"
            zout.write(file_path, arcname, compress_type=zipfile.ZIP_DEFLATED)
            added.append(arcname)

    tmp_path.replace(apk_path)

    raw = apk_path.read_bytes()
    bad_count = raw.count(b"assets/www\\")
    good_count = raw.count(b"assets/www/index.html")
    if bad_count != 0 or good_count < 2:
        raise RuntimeError(
            f"ZIP path verification failed! backslashes={bad_count}, index_hits={good_count}"
        )

    print(f"Packed {len(added)} web assets + classes.dex with strict POSIX '/' paths.")
    for a in added:
        print(f"  + {a}")


if __name__ == "__main__":
    main()
