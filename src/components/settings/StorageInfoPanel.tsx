import React, {useState} from 'react';
import {Download, RotateCcw, Upload} from 'lucide-react';
import {useData} from '../../context/DataContext';
import {SUPABASE_SCHEMA_BLUEPRINT} from '../../services/storageAdapter';

export const StorageInfoPanel: React.FC = () => {
  const {exportDatabaseJson, importDatabaseJson, resetDatabase} = useData();
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const handleDownload = () => {
    const json = exportDatabaseJson();
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aldar-realestate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      await importDatabaseJson(text);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'تعذر قراءة ملف النسخة الاحتياطية.',
      );
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-4">
        <div>
          <h3 className="font-display font-bold text-base">
            النسخ الاحتياطي واستعادة البيانات
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5 leading-6">
            تُحفظ البيانات حالياً عبر محوّل التخزين المحلي (LocalStorageAdapter)
            لتشغيل فوري كامل مع بيانات تجريبية غنية، مع إمكانية التصدير والاستيراد
            بصيغة JSON في أي وقت.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer"
            style={{backgroundColor: 'var(--brand-primary)'}}
          >
            <Download className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>تصدير نسخة احتياطية JSON</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--brand-border)] text-sm font-semibold text-[var(--brand-ink)] hover:border-[var(--brand-accent)] cursor-pointer">
            <Upload className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>استيراد نسخة احتياطية</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="sr-only"
            />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة البيانات التجريبية</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
              <span className="font-semibold text-red-800">
                سيتم استبدال جميع البيانات الحالية، متأكد؟
              </span>
              <button
                type="button"
                onClick={async () => {
                  await resetDatabase();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
              >
                نعم
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded border border-[var(--brand-border)] bg-white text-[var(--brand-ink)] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>

        {importError && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
            {importError}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 space-y-3">
        <div>
          <h3 className="font-display font-bold text-base">
            معمارية الترقية إلى Supabase (Auth + PostgreSQL + RLS)
          </h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5 leading-6">
            جميع عمليات القراءة والكتابة تمر عبر الواجهة الموحدة في{' '}
            <code className="font-mono-num text-[var(--brand-ink)]">
              src/services/storageAdapter.ts
            </code>
            . للانتقال إلى بيئة متعددة الأجهزة، يكفي استبدال{' '}
            <code className="font-mono-num text-[var(--brand-ink)]">
              LocalStorageAdapter
            </code>{' '}
            بمحوّل يطبّق الجداول وسياسات الأمان أدناه:
          </p>
        </div>

        <pre
          dir="ltr"
          className="rounded-lg bg-[#0f172a] text-[#e2e8f0] p-4 text-xs font-mono-num overflow-x-auto leading-6"
        >
          {SUPABASE_SCHEMA_BLUEPRINT}
        </pre>
      </section>
    </div>
  );
};
