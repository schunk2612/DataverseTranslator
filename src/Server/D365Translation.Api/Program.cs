using D365Translation.Api.Models.Options;
using D365Translation.Api.Services;
using D365Translation.Api.Services.Exceptions;

var builder = WebApplication.CreateBuilder(args);

const string FrontendCorsPolicy = "FrontendCorsPolicy";

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddMemoryCache();

builder.Services.Configure<EntraIdOptions>(builder.Configuration.GetSection(EntraIdOptions.SectionName));
builder.Services.Configure<FrontendOptions>(builder.Configuration.GetSection(FrontendOptions.SectionName));

builder.Services.AddSingleton<IDataverseSessionStore, DataverseSessionStore>();
builder.Services.AddSingleton<IDataverseConnectionFactory, DataverseConnectionFactory>();
builder.Services.AddSingleton<IInteractiveAuthService, InteractiveAuthService>();
builder.Services.AddScoped<IMetadataService, MetadataService>();
builder.Services.AddScoped<IFormXmlLabelService, FormXmlLabelService>();
builder.Services.AddScoped<ITranslationService, TranslationService>();

var frontendOrigin = builder.Configuration.GetSection(FrontendOptions.SectionName)["BaseUrl"] ?? "http://localhost:5173";
builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy =>
    {
        policy.WithOrigins(frontendOrigin)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var feature = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>();
        var exception = feature?.Error;

        var (statusCode, message) = exception switch
        {
            DataverseConnectionException ex => (StatusCodes.Status400BadRequest, ex.Message),
            TranslationSaveException ex => (StatusCodes.Status409Conflict, ex.Message),
            _ => (StatusCodes.Status500InternalServerError, "Es ist ein unerwarteter Fehler aufgetreten.")
        };

        context.Response.StatusCode = statusCode;
        await context.Response.WriteAsJsonAsync(new { message });
    });
});

app.UseCors(FrontendCorsPolicy);
app.UseAuthorization();
app.MapControllers();

app.Run();
