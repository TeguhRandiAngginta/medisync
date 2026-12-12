<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key'    => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel'              => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google_ai' => [
        'api_key'       => env('GEMINI_API_KEY'),
        'default_model' => env('GEMINI_MODEL', 'gemini-2.5-flash'),
    ],

    'ollama' => [
        'base_url'                  => rtrim((string) env('OLLAMA_BASE_URL', 'http://127.0.0.1:11434'), '/'),
        'vision_model'              => (string) env('OLLAMA_VISION_MODEL', 'qwen2.5vl:7b'),
        'vision_invoice_model'      => (string) env('OLLAMA_VISION_INVOICE_MODEL', 'qwen2.5vl:3b'),
        'vision_prescription_model' => (string) env('OLLAMA_VISION_PRESCRIPTION_MODEL', 'qwen2.5vl:7b'),
        'text_model'                => (string) env('OLLAMA_TEXT_MODEL', 'qwen2.5:3b'),
        'allowed_vision_models'     => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('OLLAMA_ALLOWED_VISION_MODELS', 'qwen2.5vl:3b,qwen2.5vl:7b'))
        ))),
        'timeout'                   => (int) env('OLLAMA_TIMEOUT', 60),
        'connect_timeout'           => (int) env('OLLAMA_CONNECT_TIMEOUT', 5),
        'max_image_bytes'           => (int) env('OLLAMA_MAX_IMAGE_BYTES', 5 * 1024 * 1024),
        'cache_ttl'                 => (int) env('OLLAMA_CACHE_TTL', 3600),
        'keep_alive'                => (string) env('OLLAMA_KEEP_ALIVE', '30m'),
        'num_predict'               => (int) env('OLLAMA_NUM_PREDICT', 512),
        'allowed_hosts'             => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('OLLAMA_ALLOWED_HOSTS', '127.0.0.1,localhost,::1,host.docker.internal,ollama'))
        ))),
    ],

];