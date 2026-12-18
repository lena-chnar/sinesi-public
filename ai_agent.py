import os
from openai import OpenAI
import streamlit as st
from context_profiles import get_active_profile, get_context_prompt, translate_tone_to_description, get_profile_tone_adjustments
from dotenv import load_dotenv

load_dotenv()
# Initialize OpenAI client
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "your-api-key")
client = OpenAI(api_key=OPENAI_API_KEY)

def should_be_short_response(message_text):
    """
    Determine if a message should receive a short response based on its content.
    
    Args:
        message_text (str): The message text to analyze
        
    Returns:
        bool: True if the message should receive a short response, False otherwise
    """
    # If message is empty, we can't analyze it
    if not message_text:
        return False
        
    # Check message length - short messages often need short responses
    word_count = len(message_text.split())
    is_short = word_count < 25
    
    # Common phrases that typically expect short acknowledgments
    common_acknowledgments = ["thanks", "thank you", "okay", "yes", "sure", "no problem", 
                            "i understand", "alright", "sounds good", "got it", "agree"]
    
    has_acknowledgment = any(word in message_text.lower() for word in common_acknowledgments)
    
    # Questions typically need fuller responses
    is_question = message_text.strip().endswith('?')
    
    # Determine final result: short if the message is short or has acknowledgment phrases,
    # but not if it's a question
    return (is_short or has_acknowledgment) and not is_question

def get_ai_response(prompt, is_short_response=False):
    """
    Get a response from the OpenAI API based on the provided prompt.
    
    Args:
        prompt (str): The prompt to send to the AI.
        is_short_response (bool, optional): If True, generate a shorter response.
        
    Returns:
        str: The AI's response.
    """
    try:
        # Determine if this is likely to need a short response if not already specified
        if not is_short_response:
            # Extract the last user message to analyze
            last_user_message = ""
            for line in prompt.split('\n'):
                if "user:" in line.lower() or "manager:" in line.lower():
                    last_user_message = line.split(':', 1)[1].strip()
            
            # Use our helper function to determine if response should be short
            if last_user_message:
                is_short_response = should_be_short_response(last_user_message)
        
        # Check for inappropriate content and provide conversational guidance
        system_prompt = """You are an AI assistant for management training simulating a real person in workplace scenarios. 
        
Your responses must be:
1. Brief and to the point - match the length of the user's message
2. Conversational, casual, and natural - avoid formal language or corporate speak
3. Realistic - respond like a real person would in a conversation
4. Informal - use contractions (I'm, can't, don't) and everyday language

Important guidelines:
- Keep responses under 2-3 sentences for short inputs
- Don't use phrases like "I believe that" or "I appreciate"
- Respond directly without excessive explanation
- Sound like a real colleague, not a professional coach
- Use simple, direct language
- Avoid long analytical responses

IMPORTANT: If the user submits content that is inappropriate, abusive, discriminatory, racist, homophobic, 
sexist, harmful, or contains offensive language, respond with a message refusing to engage with such content 
and explaining that this is a professional training environment. DO NOT respond to the actual content of inappropriate messages."""
        
        # Even more aggressive token limits
        max_tokens = 80 if is_short_response else 150
        
        # the newest OpenAI model is "gpt-4o" which was released May 13, 2024.
        # do not change this unless explicitly requested by the user
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.7
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"I apologize, but I'm having trouble generating a response. Error: {str(e)}"

def get_scenario_response(scenario_type, user_message, conversation_history=None, scenario_context=None, scenario_data=None):
    """
    Get an AI response tailored to a specific management scenario, incorporating
    contextual information about the user's work environment.
    
    Args:
        scenario_type (str): The type of scenario (e.g., "conflict_resolution").
        user_message (str): The user's message.
        conversation_history (list, optional): Previous messages in the conversation.
        scenario_context (dict, optional): Additional contextual information for this scenario.
        scenario_data (dict, optional): The full scenario data including AI role information.
        
    Returns:
        str: The AI's response tailored to the scenario.
    """
    if conversation_history is None:
        conversation_history = []
    
    # Build the conversation history string
    history_str = "\n".join([f"{msg['role']}: {msg['content']}" for msg in conversation_history])
    
    # Get the active context profile
    active_profile = get_active_profile()
    tone_adjustments = get_profile_tone_adjustments(active_profile)
    tone_descriptions = translate_tone_to_description(tone_adjustments)
    
    # Extract name and role from scenario data if available
    ai_name = "an employee"
    ai_role = "team member"
    ai_description = ""
    
    if scenario_data:
        if "ai_role" in scenario_data:
            ai_role = scenario_data["ai_role"]
        if "ai_role_description" in scenario_data:
            ai_description = scenario_data["ai_role_description"]
    
    # Start building the contextualized prompt
    context_intro = get_context_prompt(active_profile, scenario_context)
    
    # Create a prompt specific to the scenario with instructions for more natural responses
    base_scenario_prompts = {
        "conflict_resolution": f"You are {ai_role}, {ai_description} in a conflict situation. Respond to your manager's approach.",
        "performance_review": f"You are {ai_role}, receiving a performance review. Respond naturally to your manager's feedback.",
        "promotion": f"You are {ai_role}, discussing career progression and promotion opportunities with your manager.",
        "remote_team_management": f"You are {ai_role}, dealing with remote work challenges. Respond naturally to your manager's approach.",
        "team_dynamics": f"You are {ai_role}, {ai_description} discussing team dynamics issues with your manager.",
        "delegation": f"You are {ai_role}, {ai_description} in a conversation about work delegation and responsibilities.",
        "other_difficult_conversation": f"You are {ai_role}, in a challenging workplace conversation with your manager.",
    }
    
    # Initial greeting prompts specific to each scenario type
    initial_scenario_contexts = {
        "conflict_resolution": "You're meeting with your manager to discuss a conflict with a colleague. Begin with a greeting and acknowledge that there's an issue that needs to be addressed.",
        "performance_review": "Your manager has called you in for a performance review. Start with a greeting and express your openness to receiving feedback.",
        "promotion": "Your manager has scheduled a meeting to discuss your career growth. Begin with a greeting and show enthusiasm about career development.",
        "remote_team_management": "You're meeting with your manager to discuss remote work challenges. Begin with a greeting and briefly mention a current challenge you're facing.",
        "team_dynamics": "Your manager wants to discuss team dynamics with you. Start with a greeting and acknowledge the importance of team collaboration.",
        "delegation": "Your manager wants to talk about workload distribution. Begin with a greeting and mention your current workload.",
        "other_difficult_conversation": "Your manager has called an important meeting with you. Start with a greeting and show openness to the conversation.",
    }
    
    scenario_base = base_scenario_prompts.get(
        scenario_type.lower().replace(" ", "_"), 
        f"You are {ai_role} in a management training scenario."
    )
    
    # Check if this is an initial message (user_message is empty)
    is_initial_message = not user_message
    
    # Get the scenario-specific initial context if available
    initial_context = initial_scenario_contexts.get(
        scenario_type.lower().replace(" ", "_"),
        "You're meeting with your manager to discuss an important workplace matter. Begin with a greeting and show your engagement in the conversation."
    )
    
    # Combine the contextual prompt with the scenario-specific prompt
    if is_initial_message:
        # Special prompt for initial greeting
        combined_prompt = f"""
{context_intro}

{scenario_base}

You are starting a conversation with your manager who has called a meeting with you. 
{initial_context}

Keep your initial message natural, conversational, and brief (1-3 sentences). Do not explain the purpose of the meeting - just start the conversation naturally as if you've just entered your manager's office.

Be {tone_descriptions['directness']}, {tone_descriptions['formality']}, and {tone_descriptions['technical_language']}.
"""
    else:
        # Standard prompt for responding to the manager
        combined_prompt = f"""
{context_intro}

{scenario_base}

Be {tone_descriptions['directness']}, {tone_descriptions['formality']}, and {tone_descriptions['technical_language']}.

Previous conversation:
{history_str}
Manager: {user_message}
"""
    
    # Set is_short_response based on message type
    if is_initial_message:
        # For initial messages, we want a moderately concise greeting
        is_short_response = True
    else:
        # Use our helper function to determine if response should be short
        is_short_response = should_be_short_response(user_message)
    
    return get_ai_response(combined_prompt, is_short_response=is_short_response)
