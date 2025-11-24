import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { webhookUrl, data } = body;

        if (!webhookUrl) {
            return NextResponse.json(
                { error: 'Webhook URL is required' },
                { status: 400 }
            );
        }

        // Forward the request to n8n
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorText = await response.text();
            return NextResponse.json(
                { error: `n8n Error: ${response.statusText}`, details: errorText },
                { status: response.status }
            );
        }

        // Try to parse JSON, fallback to text if n8n returns plain text
        const responseText = await response.text();
        let responseData;
        try {
            responseData = JSON.parse(responseText);
        } catch {
            responseData = { output: responseText };
        }

        return NextResponse.json(responseData);

    } catch (error) {
        console.error('Proxy Error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
