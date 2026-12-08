export const APP_NAME = process.env.APP_NAME || 'Organizeee'

// nama habit dan judul task itu input user, jadi harus di-escape biar nggak bisa nyisipin HTML
const esc = (s = '') =>
    String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')

// kerangka umum semua email
const layout = ({ preheader, heading, content, buttonText, buttonUrl }) => `<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#fdf1ee;font-family:Arial,Helvetica,sans-serif;">
    <span style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;font-size:1px;color:#fdf1ee;">${esc(preheader)}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fdf1ee;padding:24px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border:1px solid #f3d9d3;border-radius:16px;">
                    <tr>
                        <td style="padding:24px 28px 0 28px;font-size:13px;font-weight:bold;letter-spacing:1px;color:#d4837f;">${esc(APP_NAME).toUpperCase()}</td>
                    </tr>
                    <tr>
                        <td style="padding:8px 28px 0 28px;">
                            <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.3;color:#4a2c27;">${esc(heading)}</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 28px 0 28px;font-size:15px;line-height:1.6;color:#5c4540;">${content}</td>
                    </tr>
                    ${buttonUrl ? `
                    <tr>
                        <td style="padding:24px 28px 0 28px;">
                            <a href="${esc(buttonUrl)}" style="display:inline-block;background-color:#d4837f;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 24px;border-radius:999px;">${esc(buttonText)}</a>
                        </td>
                    </tr>` : ''}
                    <tr>
                        <td style="padding:28px;font-size:12px;line-height:1.5;color:#a08a85;border-top:1px solid #f3d9d3;">
                            <div style="margin-top:0;">Email ini dikirim otomatis oleh ${esc(APP_NAME)} sebagai pengingat. Mohon tidak membalas email ini.</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`

// ---------- EMAIL HABIT ----------
export const habitEmail = ({ name, habits, appUrl }) => {
    const items = habits.map(h => `
        <tr>
            <td style="padding:12px 16px;background-color:#fff5f2;border-radius:12px;font-size:15px;color:#4a2c27;">&#9675;&nbsp;&nbsp;${esc(h)}</td>
        </tr>
        <tr><td style="height:8px;line-height:8px;font-size:8px;">&nbsp;</td></tr>`).join('')

    const content = `
        <p style="margin:0 0 16px 0;">Halo ${esc(name || 'kamu')}, ini habit yang belum kamu centang hari ini:</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>
        <p style="margin:8px 0 0 0;">Centang kalau sudah selesai ya.</p>`

    return {
        subject: 'Waktunya habit kamu!',
        html: layout({
            preheader: `Jangan lupa: ${habits.join(', ')}`,
            heading: 'Waktunya habit kamu!',
            content,
            buttonText: 'Buka dashboard',
            buttonUrl: appUrl
        }),
        text: `Halo ${name || 'kamu'}, jangan lupa:\n\n- ${habits.join('\n- ')}\n\nCentang kalau sudah selesai.`
    }
}

// ---------- EMAIL TASK ----------
export const taskEmail = ({ name, title, jam, tanggal, appUrl }) => {
    const content = `
        <p style="margin:0 0 16px 0;">Halo ${esc(name || 'kamu')}, tugas ini sebentar lagi jatuh tempo:</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
                <td style="padding:16px;background-color:#fff5f2;border-radius:12px;">
                    <div style="font-size:17px;font-weight:bold;color:#4a2c27;">${esc(title)}</div>
                    <div style="margin-top:6px;font-size:14px;color:#8a6f69;">Jatuh tempo ${esc(tanggal)}, pukul ${esc(jam)} WIB</div>
                </td>
            </tr>
        </table>`

    return {
        subject: `Deadline segera: ${title}`,
        html: layout({
            preheader: `${title} jatuh tempo pukul ${jam} WIB`,
            heading: 'Deadline segera!',
            content,
            buttonText: 'Lihat tugas',
            buttonUrl: appUrl
        }),
        text: `Halo ${name || 'kamu'}, tugas "${title}" jatuh tempo ${tanggal} pukul ${jam} WIB.`
    }
}