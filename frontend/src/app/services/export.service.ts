// services/export.service.ts
import { Injectable } from '@angular/core';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface ReportBranding {
  torneoNombre?: string;
  torneoAnio?: number | string;
  titulo?: string;
  subtitulo?: string;
  logoUrl?: string | null;
  watermarkUrl?: string | null;
  colorPrimario?: string;
  colorSecundario?: string;
  fecha?: string;
  generadoPor?: string;
}

export function brandingDesdeTorneo(t: any, tituloDefault: string): ReportBranding {
  return {
    torneoNombre: t?.nombre,
    torneoAnio: t?.anio,
    titulo: t?.titulo_reporte || tituloDefault,
    subtitulo: t?.subtitulo_reporte || undefined,
    logoUrl: t?.logo_url || null,
    watermarkUrl: t?.watermark_url || null,
    colorPrimario: t?.color_primario || '#0d47a1',
    colorSecundario: t?.color_secundario || '#1976d2',
    fecha: new Date().toLocaleDateString('es-GT'),
    generadoPor: 'FutControl'
  };
}

@Injectable({ providedIn: 'root' })
export class ExportService {

  private readonly EXPORT_WIDTH = 1200;

  private async capturar(
    element: HTMLElement,
    branding: ReportBranding = {},
    ancho = this.EXPORT_WIDTH
  ): Promise<HTMLCanvasElement> {
    if (!element) throw new Error('Elemento no encontrado para exportar');

    try { await (document as any).fonts?.ready; } catch {}

    const colorPrimario = branding.colorPrimario || '#0d47a1';

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: fixed; left: -99999px; top: 0;
      width: ${ancho}px; background: #ffffff;
      padding: 24px; box-sizing: border-box;
      font-family: 'Segoe UI', Roboto, Arial, sans-serif;
      color: #1f2937;
    `;

    // HEADER
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex; align-items: center; justify-content: space-between;
      gap: 16px; padding-bottom: 14px; margin-bottom: 18px;
      border-bottom: 3px solid ${colorPrimario};
    `;

    const left = document.createElement('div');
    left.style.cssText = 'display:flex; align-items:center; gap:14px;';

    if (branding.logoUrl) {
      const img = document.createElement('img');
      img.src = branding.logoUrl;
      img.crossOrigin = 'anonymous';
      img.style.cssText = 'height:64px; width:64px; object-fit:contain; border-radius:8px; background:#f5f7fa; padding:4px;';
      left.appendChild(img);
    }

    const titles = document.createElement('div');
    const t1 = document.createElement('div');
    t1.textContent = branding.titulo || 'Reporte';
    t1.style.cssText = `font-size:22px; font-weight:800; color:${colorPrimario}; line-height:1.15;`;
    titles.appendChild(t1);

    if (branding.torneoNombre) {
      const t2 = document.createElement('div');
      t2.textContent = `${branding.torneoNombre}${branding.torneoAnio ? ' ' + branding.torneoAnio : ''}`;
      t2.style.cssText = 'font-size:14px; font-weight:600; color:#37474f; margin-top:2px;';
      titles.appendChild(t2);
    }
    if (branding.subtitulo) {
      const t3 = document.createElement('div');
      t3.textContent = branding.subtitulo;
      t3.style.cssText = 'font-size:12px; color:#607d8b; margin-top:2px;';
      titles.appendChild(t3);
    }

    left.appendChild(titles);
    header.appendChild(left);

    const right = document.createElement('div');
    right.style.cssText = 'text-align:right; font-size:12px; color:#546e7a; line-height:1.4;';
    right.innerHTML = `
      <div><strong>Fecha:</strong> ${branding.fecha || new Date().toLocaleDateString('es-GT')}</div>
      <div><strong>Generado por:</strong> ${branding.generadoPor || 'FutControl'}</div>
    `;
    header.appendChild(right);
    wrapper.appendChild(header);

    // BODY con tabla + watermark
    const body = document.createElement('div');
    body.style.cssText = 'position: relative; padding: 8px 0;';

    if (branding.watermarkUrl) {
      const wm = document.createElement('img');
      wm.src = branding.watermarkUrl;
      wm.crossOrigin = 'anonymous';
      wm.style.cssText = 'position:absolute; inset:0; margin:auto; max-width:70%; max-height:70%; opacity:0.08; pointer-events:none; z-index:0;';
      body.appendChild(wm);
    }

    const clone = element.cloneNode(true) as HTMLElement;
    clone.style.cssText = 'position:relative; z-index:1; width:100%; max-width:none; overflow:visible; background:transparent;';
    clone.querySelectorAll<HTMLElement>('*').forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflow === 'auto') {
        el.style.overflow = 'visible';
      }
    });
    const thead = clone.querySelector('thead');
    if (thead) (thead as HTMLElement).style.background = colorPrimario;

    body.appendChild(clone);
    wrapper.appendChild(body);

    // FOOTER
    const footer = document.createElement('div');
    footer.style.cssText = `
      margin-top: 16px; padding-top: 10px;
      border-top: 1px solid #e0e0e0;
      font-size: 11px; color: #90a4ae; text-align:center;
    `;
    footer.textContent = `${branding.torneoNombre || ''} · ${branding.titulo || ''} · ${branding.fecha || new Date().toLocaleDateString('es-GT')}`;
    wrapper.appendChild(footer);

    document.body.appendChild(wrapper);
    await new Promise(r => setTimeout(r, 60));

    try {
      const canvas = await html2canvas(wrapper, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: ancho,
        windowHeight: wrapper.scrollHeight
      });
      if (!canvas || canvas.width === 0 || canvas.height === 0)
        throw new Error('Canvas vacío');
      return canvas;
    } finally {
      document.body.removeChild(wrapper);
    }
  }

  private descargarBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async exportarPNG(element: HTMLElement, filename: string, branding: ReportBranding = {}, ancho?: number) {
    const canvas = await this.capturar(element, branding, ancho);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('No se pudo generar el PNG');
    this.descargarBlob(blob, `${filename}.png`);
  }

  async exportarPDF(element: HTMLElement, filename: string, branding: ReportBranding = {}, ancho?: number) {
    const canvas = await this.capturar(element, branding, ancho);
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const imgWidth = pageWidth - margin * 2;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let remaining = imgHeight, position = margin;
    while (remaining > 0) {
      const available = pageHeight - position - margin;
      const sliceHeight = Math.min(available, remaining);
      const sliceRatio = sliceHeight / imgHeight;
      const srcY = canvas.height * (1 - remaining / imgHeight);

      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = canvas.height * sliceRatio;
      const ctx = slice.getContext('2d')!;
      ctx.drawImage(canvas, 0, srcY, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
      pdf.addImage(slice.toDataURL('image/png'), 'PNG', margin, position, imgWidth, sliceHeight);
      remaining -= sliceHeight;
      if (remaining > 0) { pdf.addPage(); position = margin; }
    }
    pdf.save(`${filename}.pdf`);
  }
}