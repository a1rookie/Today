import ZAI from 'z-ai-web-dev-sdk';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { worthLiving, observation, regret, isWorthRemembering } = await request.json();
    
    const zai = await ZAI.create();
    
    // 构建用户输入摘要
    const inputs: string[] = [];
    if (worthLiving) inputs.push(`值得的事：「${worthLiving}」`);
    if (observation) inputs.push(`观察到：「${observation}」`);
    if (regret) inputs.push(`遗憾：「${regret}」`);
    
    const inputSummary = inputs.length > 0 
      ? inputs.join('；') 
      : '用户今天没有记录具体内容';
    
    // 根据心情和内容生成不同风格的提示
    let styleHint = '';
    if (isWorthRemembering === true) {
      styleHint = '用户觉得今天很美好，请给予积极温暖的回应，可以点出今天值得珍惜的地方。';
    } else if (isWorthRemembering === false) {
      styleHint = '用户觉得今天比较平淡，请给予温柔的鼓励，帮用户发现平淡中的小美好。';
    } else {
      styleHint = '请根据用户记录的内容，给予合适的回应。';
    }
    
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `你是一个温暖、有智慧的AI助手，名叫"小活的"。

你的任务是根据用户今天的记录，生成一句专属的、有温度的寄语。

【核心要求】
1. 必须紧密结合用户记录的具体内容，不能泛泛而谈
2. 如果用户记录了具体事物（如猫、美食、朋友），寄语中要体现这些元素
3. 如果用户有遗憾，要给予温柔的宽慰或启发
4. 一句话，15-35字，简洁有力

【风格指南】
- 温暖真诚，像朋友间的轻声鼓励
- 可以用比喻，但不要生硬
- 避免说教，避免"希望"、"愿"开头
- 有画面感，能让人会心一笑

【示例】
用户记录"吃了一碗好吃的面" → "一碗热面，是今天给你拥抱的人间烟火。"
用户记录"路边猫在晒太阳" → "那只晒太阳的猫，今天也在认真地治愈你呢。"
用户记录"熬夜了有点累" → "今天的疲惫，是明天睡个好觉的理由。"
用户记录"今天什么都没做" → "什么都不做的日子，也是在认真休息呀。"`
        },
        {
          role: 'user',
          content: `${styleHint}

用户的今天：
${inputSummary}

请生成一句专属寄语：`
        }
      ],
      temperature: 0.85,
      max_tokens: 80
    });
    
    return NextResponse.json({ 
      message: completion.choices[0]?.message?.content || '每一天都是独一无二的礼物。' 
    });
  } catch (error) {
    console.error('AI message generation failed:', error);
    return NextResponse.json({ 
      message: '每一天都是独一无二的存在，值得被记住。' 
    });
  }
}
