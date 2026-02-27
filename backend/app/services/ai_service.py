"""
AI Service
AI服务 - 调用DeepSeek API生成每日寄语
"""

import httpx
import structlog
from app.core.config import settings

logger = structlog.get_logger(__name__)


class AIService:
    """AI服务类"""
    
    def __init__(self):
        self.api_key = settings.DEEPSEEK_API_KEY
        self.api_base = settings.DEEPSEEK_API_BASE
        
    async def generate_daily_message(
        self,
        worth_living: str | None = None,
        observation: str | None = None,
        regret: str | None = None,
        is_worth_remembering: bool | None = None
    ) -> str:
        """
        根据用户今天的记录生成AI寄语
        
        Args:
            worth_living: 今天哪件事没白活
            observation: 今天观察到了什么
            regret: 今天有什么遗憾
            is_worth_remembering: 这一天是否值得记住
            
        Returns:
            生成的AI寄语
        """
        if not self.api_key:
            logger.warning("DEEPSEEK_API_KEY not configured, returning default message")
            return "每一天都是独一无二的存在，值得被记住。"
        
        # 构建用户输入摘要
        inputs: list[str] = []
        if worth_living:
            inputs.append(f"值得的事：「{worth_living}」")
        if observation:
            inputs.append(f"观察到：「{observation}」")
        if regret:
            inputs.append(f"遗憾：「{regret}」")
        
        input_summary = "；".join(inputs) if inputs else "用户今天没有记录具体内容"
        
        # 根据心情和内容生成不同风格的提示
        style_hint = ""
        if is_worth_remembering is True:
            style_hint = "用户觉得今天很美好，请给予积极温暖的回应，可以点出今天值得珍惜的地方。"
        elif is_worth_remembering is False:
            style_hint = "用户觉得今天比较平淡，请给予温柔的鼓励，帮用户发现平淡中的小美好。"
        else:
            style_hint = "请根据用户记录的内容，给予合适的回应。"
        
        system_prompt = """你是一个温暖、有智慧的AI助手，名叫"小活的"。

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
用户记录"今天什么都没做" → "什么都不做的日子，也是在认真休息呀。"
"""
        
        user_prompt = f"""{style_hint}

用户的今天：
{input_summary}

请生成一句专属寄语："""
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{self.api_base}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "deepseek-chat",
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt}
                        ],
                        "temperature": 0.85,
                        "max_tokens": 80
                    }
                )
                
                if response.status_code == 200:
                    result = response.json()
                    logger.info(f"AI API response received: {result}")
                    message = result.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
                    
                    # 去除可能的引号
                    message = message.strip('"').strip('"').strip('"')
                    
                    if message:
                        logger.info(f"AI message generated successfully: {message[:50]}...")
                        return message
                    
                logger.warning(f"AI API returned empty message, status: {response.status_code}")
                
        except Exception as e:
            logger.error(f"Failed to generate AI message: {str(e)}")
        
        # 返回默认消息
        return "每一天都是独一无二的礼物。"


ai_service = AIService()
