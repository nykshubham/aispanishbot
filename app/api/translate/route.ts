import { NextResponse } from 'next/server';
import { translate } from 'google-translate-api-x';

export async function POST(req: Request) {
    try {
        const { text, targetLang = 'en' } = await req.json();

        if (!text) {
            return NextResponse.json({ error: 'Text required' }, { status: 400 });
        }

        // Use free Google Translate API
        const res = await translate(text, { to: targetLang });
        // @ts-ignore - google-translate-api-x types are tricky with the single/array return
        const translation = res.text;

        return NextResponse.json({ translation });
    } catch (error) {
        console.error('Translation error:', error);
        return NextResponse.json({ error: 'Translation failed' }, { status: 500 });
    }
}
