<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Copy Resep - {{ $prescription->prescription_number }}</title>
    <style>
        @page { margin: 28px 32px; }
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #222; font-size: 11px; line-height: 1.4; }
        table { width: 100%; border-collapse: collapse; }
        .head { border-bottom: 2px solid #246A55; padding-bottom: 8px; margin-bottom: 10px; text-align: center; }
        .name { font-size: 16px; font-weight: bold; color: #1E3A34; text-transform: uppercase; }
        .muted { color: #666; font-size: 10px; }
        .title { text-align: center; font-size: 13px; font-weight: bold; margin: 8px 0 2px; letter-spacing: 1px; }
        .subtitle { text-align: center; font-size: 9px; color: #666; margin-bottom: 10px; }
        .info td { padding: 2px 0; vertical-align: top; }
        .items th, .items td { border: 1px solid #bbb; padding: 5px 6px; text-align: left; vertical-align: top; }
        .items th { background: #EBF7F2; font-size: 10px; text-transform: uppercase; }
        .c { text-align: center !important; }
        .mark { font-weight: bold; font-style: italic; }
        .nedet { color: #b91c1c; }
        .summary { margin-top: 10px; padding: 6px 8px; border: 1px solid #246A55; font-weight: bold; }
        .sign td { text-align: center; padding-top: 6px; }
        .sign .space { height: 56px; }
        .footer { margin-top: 14px; font-size: 9px; color: #888; border-top: 1px solid #ddd; padding-top: 6px; }
    </style>
</head>
<body>
    <div class="head">
        <div class="name">{{ $pharmacy['name'] }}</div>
        <div class="muted">{{ $pharmacy['address'] }} | Telp: {{ $pharmacy['phone'] }}</div>
        @if($pharmacy['sipa'])<div class="muted">SIA: {{ $pharmacy['sipa'] }}</div>@endif
    </div>

    <div class="title">COPY RESEP (SALINAN RESEP)</div>
    <div class="subtitle">Apograph - salinan dari resep asli yang tersimpan di apotek</div>

    <table class="info">
        <tr><td width="22%">No. Resep</td><td width="3%">:</td><td width="30%">{{ $prescription->prescription_number }}</td>
            <td width="18%">Tgl. Resep</td><td width="3%">:</td><td>{{ $prescription->prescription_date->format('d/m/Y') }}</td></tr>
        <tr><td>Dokter</td><td>:</td><td>{{ $prescription->doctor_name }}</td>
            <td>Pasien</td><td>:</td><td>{{ $prescription->patient_name }}</td></tr>
    </table>

    <table class="items" style="margin-top: 10px;">
        <thead>
            <tr>
                <th class="c" width="6%">R/</th>
                <th>Nama Obat</th>
                <th class="c" width="12%">Jumlah</th>
                <th width="26%">Signa (Aturan Pakai)</th>
                <th class="c" width="14%">Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($lines as $i => $line)
            <tr>
                <td class="c">{{ $i + 1 }}</td>
                <td>{{ $line['name'] }}</td>
                <td class="c">{{ $line['quantity'] }} {{ $line['unit'] }}</td>
                <td>S {{ $line['signa'] }}</td>
                <td class="c mark {{ $line['mark'] === 'nedet' ? 'nedet' : '' }}">{{ $line['mark'] }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div class="summary">Status resep: {{ $summary }}</div>
    <div class="muted" style="margin-top: 4px;">
        det = obat sudah diserahkan penuh; det (jumlah) = diserahkan sebagian; nedet (ne detur) = belum diserahkan.
    </div>

    <table class="sign" style="margin-top: 16px;">
        <tr>
            <td width="50%">Pcc. (pro copy conform)</td>
            <td>{{ $printedAt }}<br>Apoteker Penanggung Jawab</td>
        </tr>
        <tr>
            <td class="space"></td>
            <td class="space"></td>
        </tr>
        <tr>
            <td></td>
            <td>
                <b>{{ $pharmacy['pharmacist'] ?: '(................................)' }}</b>
                @if($pharmacy['sipa_apoteker'])<br>SIPA: {{ $pharmacy['sipa_apoteker'] }}@endif
            </td>
        </tr>
    </table>

    <div class="footer">Dicetak oleh {{ $printedBy }} pada {{ $printedAt }} | Dokumen ini hanya berlaku bila ditandatangani Apoteker.</div>
</body>
</html>
